/* PRYNCE BIBLE — scripture library, study tools, bookmarks, offline chapters and player. */
/* Startup fallback and offline-shell cache recovery are enabled. */
/* Live QA diagnostic refresh. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const API = "https://bible.helloao.org/api";
  const ids = ["menuToggle","mainNav","year","prynceAudio","audioFile","audioUrl","loadAudio","playerStatus","bibleLanguage","bibleTranslation","bibleBook","bibleChapter","loadChapter","verseSearch","verseReference","compareTranslation","compareButton","saveOffline","previousChapter","nextChapter","fontDown","fontUp","readerStatus","verseList","readerAttribution","chapterAudioPanel","chapterAudioVoice","playChapterAudio","downloadTranslation","lowDataMode"];
  const el = Object.fromEntries(ids.map(id => [id,$(id)]));
  const state = {translations:[],visibleTranslations:[],books:[],chapter:null,chapterData:null,compareData:null,translation:null,book:null,chapterNumber:1,fontSize:18,audioObjectUrl:null,fullBible:null,autoPlayOnLoad:false,autoContinue:localStorage.getItem("prynce-continuous-reading")==="true",lowDataMode:localStorage.getItem("prynce-low-data-mode")!=="false",speechQueue:[],speechIndex:0,speechActive:false,speechPaused:false,speechRate:Number(localStorage.getItem("prynce-playback-speed"))||1,loadGeneration:0,chapterGeneration:0};
  const DB_NAME="prynce-bible-library",DB_VERSION=2;
  function openBibleDB(){return new Promise((resolve,reject)=>{const request=indexedDB.open(DB_NAME,DB_VERSION);request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains("translations"))db.createObjectStore("translations",{keyPath:"id"});if(!db.objectStoreNames.contains("chapters"))db.createObjectStore("chapters",{keyPath:"key"});};request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});}
  async function dbGet(id){const db=await openBibleDB();return new Promise((resolve,reject)=>{const req=db.transaction("translations").objectStore("translations").get(id);req.onsuccess=()=>resolve(req.result||null);req.onerror=()=>reject(req.error);});}
  async function dbPut(value){const db=await openBibleDB();return new Promise((resolve,reject)=>{const req=db.transaction("translations","readwrite").objectStore("translations").put(value);req.onsuccess=()=>resolve(true);req.onerror=()=>reject(req.error);});}
  async function dbGetAll(){const db=await openBibleDB();return new Promise((resolve,reject)=>{const req=db.transaction("translations").objectStore("translations").getAll();req.onsuccess=()=>resolve(req.result||[]);req.onerror=()=>reject(req.error);});}
  async function dbGetChapter(key){const db=await openBibleDB();return new Promise((resolve,reject)=>{const req=db.transaction("chapters").objectStore("chapters").get(key);req.onsuccess=()=>resolve(req.result?.data||null);req.onerror=()=>reject(req.error);});}
  async function dbPutChapter(key,data){const db=await openBibleDB();return new Promise((resolve,reject)=>{const req=db.transaction("chapters","readwrite").objectStore("chapters").put({key,data,savedAt:new Date().toISOString()});req.onsuccess=()=>resolve(true);req.onerror=()=>reject(req.error);});}
  function chapterFromDownloadedBible(full,bookId,chapterNumber){
    if(!full?.downloadedAt||!full.books?.length)return null;
    const book=full.books.find(item=>item.id===bookId);
    if(!book?.chapters?.length)return null;
    const entry=book.chapters.find(item=>Number(item.number??item.chapter?.number)===Number(chapterNumber))||book.chapters[Number(chapterNumber)-1];
    if(!entry)return null;
    const chapter=entry.chapter||entry;
    if(!Array.isArray(chapter.content))return null;
    return {translation:full.translation,book,chapter,thisChapterAudioLinks:entry.thisChapterAudioLinks||{},thisChapterAudioTimings:entry.thisChapterAudioTimings||{}};
  }
  const BOOK_NAMES = {GEN:"Genesis",EXO:"Exodus",LEV:"Leviticus",NUM:"Numbers",DEU:"Deuteronomy",JOS:"Joshua",JDG:"Judges",RUT:"Ruth","1SA":"1 Samuel","2SA":"2 Samuel","1KI":"1 Kings","2KI":"2 Kings","1CH":"1 Chronicles","2CH":"2 Chronicles",EZR:"Ezra",NEH:"Nehemiah",EST:"Esther",JOB:"Job",PSA:"Psalms",PRO:"Proverbs",ECC:"Ecclesiastes",SNG:"Song of Solomon",ISA:"Isaiah",JER:"Jeremiah",LAM:"Lamentations",EZK:"Ezekiel",DAN:"Daniel",HOS:"Hosea",JOL:"Joel",AMO:"Amos",OBA:"Obadiah",JON:"Jonah",MIC:"Micah",NAM:"Nahum",HAB:"Habakkuk",ZEP:"Zephaniah",HAG:"Haggai",ZEC:"Zechariah",MAL:"Malachi",MAT:"Matthew",MRK:"Mark",LUK:"Luke",JHN:"John",ACT:"Acts",ROM:"Romans","1CO":"1 Corinthians","2CO":"2 Corinthians",GAL:"Galatians",EPH:"Ephesians",PHP:"Philippians",COL:"Colossians","1TH":"1 Thessalonians","2TH":"2 Thessalonians","1TI":"1 Timothy","2TI":"2 Timothy",TIT:"Titus",PHM:"Philemon",HEB:"Hebrews",JAS:"James","1PE":"1 Peter","2PE":"2 Peter","1JN":"1 John","2JN":"2 John","3JN":"3 John",JUD:"Jude",REV:"Revelation"};
  const LOW_DATA_TRANSLATIONS=[
    {id:"eng_kjv",name:"King James Version",englishName:"King James Version",shortName:"KJV",language:"eng",languageName:"English",languageEnglishName:"English",availableFormats:["json"],numberOfBooks:66,license:{attribution:"not-required",commercialUse:"allowed",derivatives:"allowed",copyleft:false,publicDomain:true},licenseUrl:"https://ebible.org/Scriptures/details.php?id=eng-kjv",licenseNotice:"Public domain · King James Version."},
    {id:"BSB",name:"Berean Standard Bible",englishName:"Berean Standard Bible",shortName:"BSB",language:"eng",languageName:"English",languageEnglishName:"English",availableFormats:["json"],numberOfBooks:66,license:{attribution:"not-required",commercialUse:"allowed",derivatives:"allowed",copyleft:false,publicDomain:true},licenseNotice:"Public domain · Berean Standard Bible."},
    {id:"ENGWEBP",name:"World English Bible",englishName:"World English Bible",shortName:"WEB",language:"eng",languageName:"English",languageEnglishName:"English",availableFormats:["json"],numberOfBooks:66,license:{attribution:"not-required",commercialUse:"allowed",derivatives:"allowed",copyleft:false,publicDomain:true},licenseNotice:"Public domain · World English Bible."},
    {id:"twi_asa",name:"Biblica® Wɔnhia ɛho kwamma nwoma Asante Twi Nkwa Asɛm",englishName:"Asante Twi Bible",shortName:"ASA",language:"twi",languageName:"Akan",languageEnglishName:"Akan",availableFormats:["json"],numberOfBooks:66,license:{attribution:"required",commercialUse:"allowed",derivatives:"allowed",copyleft:true,publicDomain:false},licenseUrl:"https://ebible.org/Scriptures/details.php?id=twiasante"},
    {id:"twi_aka",name:"Biblica® Wonhia ɛho kwamma nhoma Akuapem Twi Nkwa Asɛm",englishName:"Akuapem Twi Bible",shortName:"AKA",language:"twi",languageName:"Akan",languageEnglishName:"Akan",availableFormats:["json"],numberOfBooks:66,license:{attribution:"required",commercialUse:"allowed",derivatives:"allowed",copyleft:true,publicDomain:false},licenseUrl:"https://ebible.org/Scriptures/details.php?id=twi"},
    {id:"ewe_bib",name:"Biblica® Se aɖeke mebla Biblia zazã o Agbenya La™",englishName:"Éwé Bible",shortName:"BIB",language:"ewe",languageName:"Eʋegbe",languageEnglishName:"Ewe",availableFormats:["json"],numberOfBooks:66,license:{attribution:"required",commercialUse:"allowed",derivatives:"allowed",copyleft:true,publicDomain:false},licenseUrl:"https://ebible.org/Scriptures/details.php?id=ewe"},
    {id:"ada_bib",name:"Open Dangme Living New Testament & Psalms",englishName:"Open Dangme Living New Testament & Psalms",shortName:"ODL",language:"ada",languageName:"Adangme",languageEnglishName:"Adangme",availableFormats:["json"],numberOfBooks:28,license:{attribution:"required",commercialUse:"allowed",derivatives:"allowed",copyleft:true,publicDomain:false},licenseUrl:"https://creativecommons.org/licenses/by-sa/4.0/",licenseNotice:"Biblica, Inc."},
    {id:"nzi_bib",name:"Open Nzema Word of Life",englishName:"Open Nzema Word of Life",shortName:"NWL",language:"nzi",languageName:"Nzima",languageEnglishName:"Nzima",availableFormats:["json"],numberOfBooks:5,license:{attribution:"required",commercialUse:"allowed",derivatives:"allowed",copyleft:true,publicDomain:false},licenseUrl:"https://creativecommons.org/licenses/by-sa/4.0/",licenseNotice:"Biblica, Inc."},
  ];
  const GHANA_CATALOGUE_URL="https://arc.dbs.org/data/countries/GH/";
  const GHANA_EXTERNAL_LINKS={
    ga:{name:"Ga",url:"https://www.bible.com/languages/gaa",reader:true},
    fante:{name:"Fante / Mfantse",url:"https://www.bible.com/languages/fat",reader:true},
    dagbani:{name:"Dagbani",url:"https://www.bible.com/languages/dag",reader:true},
    dagaare:{name:"Dagaare",url:"https://www.bible.com/languages/dga",reader:true},
    esahie:{name:"Esahie",url:"https://www.bible.com/versions/2710",reader:true},
    komba:{name:"Komba",url:"https://www.bible.com/languages/kpf",reader:true},
    konkomba:{name:"Konkomba",url:"https://www.bible.com/languages/xon",reader:true},
    farefare:{name:"Farefare / Gurene",url:"https://www.bible.com/languages/gur",reader:true},
    kusaal:{name:"Kusaal",url:"https://www.bible.com/languages/kus",reader:true},
    gonja:{name:"Gonja",url:"https://www.bible.com/languages/gjn",reader:true},
    mampruli:{name:"Mampruli",url:"https://www.bible.com/languages/maw",reader:true},
    bono:{name:"Bono Twi",url:GHANA_CATALOGUE_URL},
    gurune:{name:"Gurune",url:GHANA_CATALOGUE_URL},
    awutu:{name:"Awutu",url:GHANA_CATALOGUE_URL},
    effutu:{name:"Effutu Senya",url:GHANA_CATALOGUE_URL},
    wassa:{name:"Wassa",url:GHANA_CATALOGUE_URL},
    avatime:{name:"Avatime",url:GHANA_CATALOGUE_URL},
    kasem:{name:"Kasem",url:GHANA_CATALOGUE_URL},
    bimoba:{name:"Bimoba",url:GHANA_CATALOGUE_URL},
    chumburung:{name:"Chumburung",url:GHANA_CATALOGUE_URL},
    wali:{name:"Wali",url:GHANA_CATALOGUE_URL},
    sisaali:{name:"Sisaali",url:GHANA_CATALOGUE_URL},
    buli:{name:"Buli",url:GHANA_CATALOGUE_URL},
    nafaanra:{name:"Nafaanra",url:GHANA_CATALOGUE_URL},
    vagala:{name:"Vagala",url:GHANA_CATALOGUE_URL},
    deg:{name:"Deg",url:GHANA_CATALOGUE_URL},
    nawuri:{name:"Nawuri",url:GHANA_CATALOGUE_URL},
    nkonya:{name:"Nkonya",url:GHANA_CATALOGUE_URL},
    ahanta:{name:"Ahanta",url:GHANA_CATALOGUE_URL},
    logba:{name:"Logba",url:GHANA_CATALOGUE_URL},
    tuwuli:{name:"Tuwuli",url:GHANA_CATALOGUE_URL},
    siwu:{name:"Siwu",url:GHANA_CATALOGUE_URL},
    sekpele:{name:"Sekpele",url:GHANA_CATALOGUE_URL},
    tafi:{name:"Tafi",url:GHANA_CATALOGUE_URL},
    selee:{name:"Sɛlɛɛ",url:GHANA_CATALOGUE_URL},
    jwira:{name:"Jwira-Pepesa",url:GHANA_CATALOGUE_URL},
    sign:{name:"Ghanaian Sign Language",url:GHANA_CATALOGUE_URL},
    ghana:{name:"Ghanaian languages",url:GHANA_CATALOGUE_URL}
  };
  const text = value => String(value ?? "");
  const setStatus = message => { if(el.readerStatus) el.readerStatus.textContent = message; };
  async function getJSON(url) {
    const controller=new AbortController();
    const timeout=window.setTimeout(()=>controller.abort(),15000);
    try{
      const response=await fetch(url,{headers:{Accept:"application/json"},signal:controller.signal});
      if(!response.ok)throw new Error("Scripture service returned "+response.status);
      return await response.json();
    }catch(error){if(error.name==="AbortError")throw new Error("The Bible service took too long. Try again or open a saved chapter.");throw error;}
    finally{window.clearTimeout(timeout);}
  }
  function addOptions(select,items,value,label) {
    select.replaceChildren();
    items.forEach(item => { const option=document.createElement("option"); option.value=value(item); option.textContent=label(item); select.appendChild(option); });
  }
  function selectedTranslation() { return state.translations.find(item=>item.id===el.bibleTranslation.value); }
  function savedBookmarks() { try{return JSON.parse(localStorage.getItem("prynce-bible-bookmarks")||"[]");}catch{return[];} }
  function saveBookmark(ref,verseText,translation) {
    const items=savedBookmarks(), index=items.findIndex(item=>item.reference===ref&&item.translation===translation);
    if(index>=0) items.splice(index,1); else items.push({reference:ref,text:verseText,translation,createdAt:new Date().toISOString()});
    localStorage.setItem("prynce-bible-bookmarks",JSON.stringify(items));
  }
  function cacheKey(translation,book,chapter){return "prynce-chapter:"+translation+":"+book+":"+chapter;}
  function renderChapter(data,translationId) {
    state.chapterData=data; state.compareData=null;
    const content=data.chapter?.content||[];
    const contentText=value=>typeof value==="string"?value:(value?.text||value?.heading||"");
    const verseText=item=>item.text??(item.content||[]).map(contentText).join("");
    el.verseList.replaceChildren();
    let count=0;
    content.forEach(item=>{
      if(item.type==="heading"){const heading=document.createElement("h3");heading.className="verse-heading";heading.textContent=item.text|| (item.content||[]).map(contentText).join(" ");el.verseList.appendChild(heading);return;}
      if(item.type!=="verse") return;
      count++;
      const row=document.createElement("article");row.className="verse-item";
      const number=document.createElement("span");number.className="verse-number";number.textContent=item.number;
      const verse=document.createElement("p");verse.className="verse-text";verse.style.fontSize=state.fontSize+"px";verse.textContent=verseText(item);
      const buttons=document.createElement("div");buttons.className="verse-buttons";
      const currentBook=data.book?.commonName||data.book?.name||BOOK_NAMES[state.book]||state.book;
      const reference=currentBook+" "+state.chapterNumber+":"+item.number;
      verse.classList.add("verse-text-link");verse.setAttribute("role","link");verse.tabIndex=0;verse.setAttribute("aria-label","Open "+reference);
      const openVerse=()=>searchReference(reference);
      verse.addEventListener("click",openVerse);
      verse.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();openVerse();}});
      const save=document.createElement("button");save.type="button";save.className="verse-save";
      const updateSave=()=>save.textContent=savedBookmarks().some(v=>v.reference===reference&&v.translation===translationId)?"★ Saved":"☆ Save";
      updateSave();save.addEventListener("click",()=>{saveBookmark(reference,verseText(item),translationId);updateSave();});
      const share=document.createElement("button");share.type="button";share.className="verse-share";share.textContent="Share";
      share.addEventListener("click",async()=>{const payload=reference+" ("+translationId+") "+item.text;try{if(navigator.share)await navigator.share({title:"PRYNCE BIBLE · "+reference,text:payload});else if(navigator.clipboard){await navigator.clipboard.writeText(payload);share.textContent="Copied";}}catch{}});
      const open=document.createElement("button");open.type="button";open.className="verse-open";open.textContent="Open passage";open.setAttribute("aria-label","Open "+reference);open.addEventListener("click",()=>searchReference(reference));buttons.append(open,save,share);row.append(number,verse,buttons);el.verseList.appendChild(row);
    });
    const translation=data.translation||selectedTranslation();
    const notice=translation?.licenseNotice||translation?.licenseNotes||(translation?.license?.attribution==="required"?"Attribution required · publisher reuse terms apply.":"Edition licence applies to this text.");
    el.readerAttribution.replaceChildren(document.createTextNode((translation?.englishName||translation?.name||translationId)+" · "+count+" verses · "+notice+" "));
    if(translation?.licenseUrl){
      const licenceLink=document.createElement("a");
      licenceLink.href=translation.licenseUrl;licenceLink.target="_blank";licenceLink.rel="noopener noreferrer";
      licenceLink.textContent="View licence and attribution";
      el.readerAttribution.append(licenceLink);
    }
    setStatus((data.book?.commonName||data.book?.name||state.book)+" "+state.chapterNumber+" · "+count+" verses · "+(navigator.onLine?"Online":"Offline copy"));
    setupAudio(data);
    if(el.saveOffline)el.saveOffline.textContent="↓ Save chapter offline";
  }
  function speechLanguageCandidates(translation) {
    const code=(translation?.language||"").toLowerCase();
    const name=((translation?.languageEnglishName||"")+" "+(translation?.languageName||"")+" "+(translation?.englishName||"")+" "+(translation?.name||"")).toLowerCase();
    const aliases={
      twi:["tw","ak","ak-GH","tw-GH"],akan:["ak","ak-GH","tw","tw-GH"],
      ga:["gaa","gaa-GH"],gaa:["gaa","gaa-GH"],
      ewe:["ee","ee-GH"],fante:["fat","fat-GH","ak","ak-GH"],
      dangme:["ada","ada-GH"],ada:["ada","ada-GH"],
      eng:["en"],fra:["fr"],fre:["fr"],spa:["es"],por:["pt"],deu:["de"],ger:["de"],ita:["it"],
      swh:["sw"],swa:["sw"],ara:["ar"],hin:["hi"],amh:["am"],yor:["yo"],ibo:["ig"],hau:["ha"]
    };
    if(/asante|akuapem|twi/.test(name))return aliases.twi;
    if(/akan/.test(name))return aliases.akan;
    if(/fante/.test(name))return aliases.fante;
    if(/ga/.test(name))return aliases.ga;
    if(/ewe/.test(name))return aliases.ewe;
    if(/dangme/.test(name))return aliases.dangme;
    return aliases[code]||[code.length===2?code:code.slice(0,2)].filter(Boolean);
  }
  function stopSpeech() {
    if("speechSynthesis" in window)window.speechSynthesis.cancel();
    el.verseList?.querySelectorAll(".is-speaking-verse").forEach(row=>{row.classList.remove("is-speaking-verse");row.removeAttribute("aria-current");});
    window.dispatchEvent(new CustomEvent("prynce:versechange",{detail:{number:null}}));
    state.speechQueue=[];state.speechIndex=0;state.speechActive=false;state.speechPaused=false;const pauseButton=$("pauseSpeaking");if(pauseButton){pauseButton.disabled=true;pauseButton.textContent="Pause reading";}
  }
  function speakNextVerse() {
    if(!state.speechActive||state.speechIndex>=state.speechQueue.length){
      state.speechActive=false;
      if(el.playerStatus)el.playerStatus.textContent="Chapter narration finished.";
      const pauseButton=$("pauseSpeaking");if(pauseButton){pauseButton.disabled=true;pauseButton.textContent="Pause reading";}
      if(state.autoContinue)advanceChapter().catch(error=>{if(el.playerStatus)el.playerStatus.textContent="Next chapter could not load: "+error.message;});
      return;
    }
    const item=state.speechQueue[state.speechIndex++];
    const verseRows=[...el.verseList.querySelectorAll(".verse-item")];
    verseRows.forEach(row=>row.classList.remove("is-speaking-verse"));
    const activeRow=verseRows.find(row=>row.querySelector(".verse-number")?.textContent?.trim()===String(item.number));
    if(activeRow){
      activeRow.classList.add("is-speaking-verse");
      activeRow.setAttribute("aria-current","location");
      window.dispatchEvent(new CustomEvent("prynce:versechange",{detail:{number:item.number}}));
      activeRow.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"center"});
      if(el.playerStatus)el.playerStatus.textContent="Reading "+(state.book||"Scripture")+" · verse "+item.number;
    }
    const utterance=new SpeechSynthesisUtterance(item.text);
    utterance.lang=item.voice?.lang||item.candidates[0]||"";
    utterance.rate=state.speechRate;
    if(item.voice)utterance.voice=item.voice;
    utterance.onend=()=>{activeRow?.classList.remove("is-speaking-verse");activeRow?.removeAttribute("aria-current");speakNextVerse();};
    utterance.onerror=()=>{activeRow?.classList.remove("is-speaking-verse");activeRow?.removeAttribute("aria-current");state.speechActive=false;state.speechPaused=false;const pauseButton=$("pauseSpeaking");if(pauseButton){pauseButton.disabled=true;pauseButton.textContent="Pause reading";}if(el.playerStatus)el.playerStatus.textContent="This device could not speak this language. Try a recorded narration or install a matching voice.";};
    window.speechSynthesis.speak(utterance);
  }
  function getSpeechVoices() {
    const synth=window.speechSynthesis;
    const voices=synth.getVoices();
    if(voices.length)return Promise.resolve(voices);
    return new Promise(resolve=>{
      let finished=false;
      const done=()=>{if(finished)return;finished=true;synth.removeEventListener?.("voiceschanged",done);resolve(synth.getVoices());};
      synth.addEventListener?.("voiceschanged",done,{once:true});
      window.setTimeout(done,1500);
    });
  }
  async function speakChapter(data,translation) {
    if(!("speechSynthesis" in window)||!("SpeechSynthesisUtterance" in window)){
      if(el.playerStatus)el.playerStatus.textContent="This browser does not provide text-to-speech. Use a recorded chapter narration.";
      return;
    }
    const candidates=speechLanguageCandidates(translation);
    const voices=await getSpeechVoices();
    const voice=voices.find(v=>candidates.some(code=>v.lang.toLowerCase()===code.toLowerCase()||v.lang.toLowerCase().startsWith(code.toLowerCase()+"-")));
    if(!voice){
      if(el.playerStatus)el.playerStatus.textContent="No matching speech voice is installed for "+(translation?.languageEnglishName||translation?.language||"this language")+".";
      setStatus("No matching device voice is available for this language. Install a compatible voice or use a recorded narration.");
      return;
    }
    const content=data.chapter?.content||[];
    const contentText=value=>typeof value==="string"?value:(value?.text||value?.heading||"");
    const items=content.filter(v=>v.type==="verse").map(v=>({number:v.number,text:"Verse "+v.number+". "+(v.text??(v.content||[]).map(contentText).join("")),candidates,voice})).filter(v=>v.text.trim());
    if(!items.length){if(el.playerStatus)el.playerStatus.textContent="No readable verses were found in this chapter.";return;}
    stopSpeech();
    state.speechQueue=items;state.speechIndex=0;state.speechActive=true;state.speechPaused=false;
    const pauseButton=$("pauseSpeaking");if(pauseButton){pauseButton.disabled=false;pauseButton.textContent="Pause reading";}
    if(el.playerStatus)el.playerStatus.textContent="Reading this chapter aloud in "+(translation?.languageEnglishName||translation?.language||voice.lang)+"…";
    setStatus("PRYNCE PLAYER is reading the chapter using the installed "+voice.lang+" voice.");
    speakNextVerse();
  }
  function setupAudio(data) {
    const links=data.thisChapterAudioLinks||{};
    const entries=Object.entries(links);
    if(!entries.length){
      el.chapterAudioPanel.hidden=true;
      if(state.autoPlayOnLoad){
        state.autoPlayOnLoad=false;
        speakChapter(data,selectedTranslation());
      }
      return;
    }
    el.chapterAudioPanel.hidden=false;
    addOptions(el.chapterAudioVoice,entries,entry=>entry[1],entry=>entry[0]+" narration");
    el.playChapterAudio.disabled=false;
    if(state.autoPlayOnLoad){
      state.autoPlayOnLoad=false;
      const [reader,audioUrl]=entries[0];
      el.chapterAudioVoice.value=audioUrl;
      el.prynceAudio.src=audioUrl;
      el.prynceAudio.load();
      if(el.playerStatus)el.playerStatus.textContent="Starting "+reader+" chapter narration in PRYNCE PLAYER…";
      el.prynceAudio.play().then(()=>{
        if(el.playerStatus)el.playerStatus.textContent="Playing "+reader+" chapter narration in PRYNCE PLAYER.";
        setStatus("Audio is playing automatically · "+reader+" narration.");
      }).catch(()=>{
        if(el.playerStatus)el.playerStatus.textContent="Your browser blocked automatic playback. Tap Play to start the selected narration.";
        setStatus("Narration is ready. Tap Play if your browser blocks automatic playback.");
      });
    }
  }
  async function loadChapter(useCache=true) {
    const generation=++state.chapterGeneration;
    const translation=el.bibleTranslation.value,bookId=el.bibleBook.value,chapterNumber=Number(el.bibleChapter.value);
    if(!translation||!bookId){state.autoPlayOnLoad=false;return;}
    state.translation=translation;state.book=bookId;state.chapterNumber=chapterNumber;
    try{localStorage.setItem("prynce-last-reading",JSON.stringify({translation,book:bookId,chapter:chapterNumber,savedAt:Date.now()}));}catch{}
    const current=()=>generation===state.chapterGeneration&&translation===el.bibleTranslation.value&&bookId===el.bibleBook.value&&chapterNumber===Number(el.bibleChapter.value);
    const key=cacheKey(translation,bookId,chapterNumber);
    setStatus("Loading "+(BOOK_NAMES[bookId]||bookId)+" "+chapterNumber+"…");
    const downloaded=state.fullBible?.id===translation?chapterFromDownloadedBible(state.fullBible,bookId,chapterNumber):null;
    if(downloaded){if(!current())return;state.chapter=downloaded;renderChapter(downloaded,translation);setStatus("Downloaded Bible · "+(downloaded.book?.commonName||bookId)+" "+chapterNumber+" · works offline");return;}
    // Local-first: previously opened chapters render immediately, online or offline.
    // Scripture chapter JSON is static, so there is no need to re-fetch a saved chapter.
    if(useCache){
      try{
        const cached=await dbGetChapter(key);
        if(!current())return;
        if(cached){
          state.chapter=cached;
          renderChapter(cached,translation);
          setStatus("Saved chapter · "+(cached.book?.commonName||BOOK_NAMES[bookId]||bookId)+" "+chapterNumber+(navigator.onLine?" · ready":" · available offline"));
          return;
        }
      }catch(error){if(!navigator.onLine&&current()){setStatus("Could not open saved chapter: "+error.message);return;}}
    }
    try{
      const data=await getJSON(API+"/"+encodeURIComponent(translation)+"/"+encodeURIComponent(bookId)+"/"+chapterNumber+".json");
      if(!current())return;
      state.chapter=data;renderChapter(data,translation);
      try{await dbPutChapter(key,data);}catch(error){setStatus("Chapter opened, but could not save offline: "+error.message);}
    }catch(error){
      if(!current())return;
      state.autoPlayOnLoad=false;
      if(current())setStatus("Could not load this chapter. Connect briefly to open it once, then it will be saved for offline reading. "+error.message);
    }
  }
  async function advanceChapter(){
    const bookIndex=state.books.findIndex(book=>book.id===el.bibleBook.value);
    const book=state.books[bookIndex];
    if(Number(el.bibleChapter.value)<(book?.numberOfChapters||1)){el.bibleChapter.value=String(Number(el.bibleChapter.value)+1);}
    else if(bookIndex>=0&&bookIndex<state.books.length-1){
      const next=state.books[bookIndex+1];el.bibleBook.value=next.id;
      addOptions(el.bibleChapter,Array.from({length:next.numberOfChapters||1},(_,i)=>i+1),n=>String(n),n=>String(n));el.bibleChapter.value="1";
    }else{state.autoContinue=false;const toggle=$("continuousBibleReading");if(toggle)toggle.checked=false;localStorage.setItem("prynce-continuous-reading","false");if(el.playerStatus)el.playerStatus.textContent="You have finished the final book. Praise God for completing the Bible!";return;}
    await loadChapterWithAudio();
  }
  async function loadChapterWithAudio(){state.autoPlayOnLoad=true;try{await loadChapter();}catch(error){state.autoPlayOnLoad=false;throw error;}}
  async function loadBooks() {
    const generation=++state.loadGeneration;
    const translation=el.bibleTranslation.value;
    state.chapterGeneration++;
    if(!translation){state.books=[];state.fullBible=null;setStatus("Choose an available Bible edition first.");return;}
    state.translation=translation;
    state.fullBible=null;
    try{state.fullBible=await dbGet(translation);}catch{}
    if(generation!==state.loadGeneration||translation!==el.bibleTranslation.value)return;
    setStatus("Loading books for "+translation+"…");
    let bookList;
    if(state.fullBible?.books?.length){
      bookList=state.fullBible.books;
    }else{
      const data=await getJSON(API+"/"+encodeURIComponent(translation)+"/books.json");
      if(generation!==state.loadGeneration||translation!==el.bibleTranslation.value)return;
      bookList=data.books||[];
    }
    if(generation!==state.loadGeneration||translation!==el.bibleTranslation.value)return;
    if(!Array.isArray(bookList)||!bookList.length)throw new Error("The Bible catalogue returned no books for "+translation+".");
    state.books=bookList;
    if(!state.fullBible?.downloadedAt){try{await dbPut({id:translation,translation:selectedTranslation(),books:bookList,catalogOnly:true});}catch{}}
    if(generation!==state.loadGeneration||translation!==el.bibleTranslation.value)return;
    // Resume the last book and chapter for this translation on this device.
    let lastReading=null;
    try{lastReading=JSON.parse(localStorage.getItem("prynce-last-reading")||"null");}catch{}
    const previousBookId=el.bibleBook.value;
    const resume=lastReading&&lastReading.translation===translation&&state.books.some(b=>b.id===lastReading.book);
    const chosenBookId=resume?lastReading.book:(state.books.some(b=>b.id===previousBookId)?previousBookId:state.books[0].id);
    // The selector must be populated from the active edition before choosing its chapter.
    addOptions(el.bibleBook,state.books,b=>b.id,b=>b.commonName||b.name||BOOK_NAMES[b.id]||b.id);
    if(chosenBookId)el.bibleBook.value=chosenBookId;
    const activeBook=state.books.find(b=>b.id===el.bibleBook.value);
    const chapters=Array.from({length:activeBook?.numberOfChapters||1},(_,i)=>i+1);
    addOptions(el.bibleChapter,chapters,n=>String(n),n=>String(n));
    if(resume&&Number.isInteger(Number(lastReading.chapter))&&Number(lastReading.chapter)>=1&&Number(lastReading.chapter)<=chapters.length){
      el.bibleChapter.value=String(Number(lastReading.chapter));
      if(el.readerStatus)el.readerStatus.textContent="Welcome back · resuming "+(activeBook.commonName||activeBook.name)+" "+lastReading.chapter;
    }
    await loadChapter();
  }
  function languageMatches(t,filter) {
    const code=(t.language||"").toLowerCase();
    const name=((t.languageEnglishName||"")+" "+(t.languageName||"")+" "+(t.englishName||"")+" "+(t.name||"")).toLowerCase();
    const map={
      twi:()=>code==="twi"||/twi|akan/.test(name),
      asante:()=>t.id==="twi_asa"||/asante twi/.test(name),
      akuapem:()=>t.id==="twi_aka"||/akuapem/.test(name),
      ga:()=>code==="gaa"||/ga bible|ga-dangme|ga-adangbe/.test(name),
      fante:()=>code==="fat"||/fante|mfantse/.test(name),
      ewe:()=>code==="ewe"||/ewe|eʋe/.test(name),
      dangme:()=>code==="ada"||t.id==="ada_bib"||/dangme|adangme/.test(name),
      nzema:()=>code==="nzi"||t.id==="nzi_bib"||/nzema|nzima/.test(name),
      dagbani:()=>code==="dag"||/dagbani/.test(name),
      dagaare:()=>code==="dga"||/dagaare|dagaaba/.test(name),
      esahie:()=>/esahie|eshahie|sefw/.test(name),
      komba:()=>code==="kpf"||/komba/.test(name),
      konkomba:()=>code==="xon"||/konkomba/.test(name),
      farefare:()=>code==="gur"||/farefare|gurene|gurune/.test(name),
      kusaal:()=>code==="kus"||/kusaal/.test(name),
      gonja:()=>code==="gjn"||/gonja/.test(name),
      mampruli:()=>code==="maw"||/mampruli/.test(name),
      bono:()=>/bono/.test(name),
      gurune:()=>/gurune|gurune/.test(name),
      awutu:()=>/awutu/.test(name),
      effutu:()=>/effutu|senya/.test(name),
      wassa:()=>/wassa/.test(name),
      avatime:()=>code==="avn"||/avatime/.test(name),
      kasem:()=>code==="xsm"||/kasem/.test(name),
      bimoba:()=>code==="bim"||/bimoba/.test(name),
      chumburung:()=>code==="ncu"||/chumburung/.test(name),
      wali:()=>code==="wlx"||/wali/.test(name),
      sisaali:()=>code==="sil"||/sisaali|sissala/.test(name),
      buli:()=>code==="bwu"||/buli/.test(name),
      nafaanra:()=>code==="nfr"||/nafaanra/.test(name),
      vagala:()=>code==="vag"||/vagala/.test(name),
      deg:()=>code==="mzw"||/deg/.test(name),
      nawuri:()=>code==="naw"||/nawuri/.test(name),
      nkonya:()=>code==="nko"||/nkonya/.test(name),
      ahanta:()=>code==="aha"||/ahanta/.test(name),
      logba:()=>code==="lgq"||/logba/.test(name),
      tuwuli:()=>code==="bov"||/tuwuli/.test(name),
      siwu:()=>code==="akp"||/siwu/.test(name),
      sekpele:()=>code==="lip"||/sekpele/.test(name),
      tafi:()=>code==="tcd"||/tafi/.test(name),
      selee:()=>code==="snw"||/sɛlɛɛ|selee/.test(name),
      jwira:()=>code==="jwi"||/jwira pepesa/.test(name),
      sign:()=>code==="gse"||/ghanaian sign/.test(name),
      ghana:()=>["twi","ewe","ada","nzi","gaa","fat","dag","dga","kpf","xon","gur","kus","gjn","maw","avn","xsm","bim","ncu","wlx","sil","bwu","nfr","vag","mzw","naw","nko","aha","lgq","bov","akp","lip","tcd","snw","gse"].includes(code)||/asante twi|akuapem|mfantse|fante|ga bible|dagbani|dagaare|ewe|dangme|adangme|nzema|nzima|esahie|komba|konkomba|farefare|gurune|kusaal|gonja|mampruli|bono|awutu|effutu|wassa|avatime|kasem|bimoba|chumburung|wali|sisaali|buli|nafaanra|vagala|nawuri|nkonya|ahanta|logba|tuwuli|siwu|sekpele|sɛlɛɛ/.test(name)
    };
    return filter==="all"||!!map[filter]?.();
  }
  function renderFeaturedTranslations() {
    const host=$("featuredTranslationGrid");
    if(!host)return;
    const featured=[
      {title:"Berean Standard Bible",match:t=>t.id==="BSB"},
      {title:"World English Bible",match:t=>t.id==="ENGWEBP"},
      {title:"King James Version",match:t=>/king james version|\\bkjv\\b/i.test((t.englishName||"")+" "+(t.name||""))}
    ];
    host.replaceChildren();
    featured.forEach(item=>{
      const translation=state.translations.find(item.match);
      const card=document.createElement("article");card.className="featured-card";
      const heading=document.createElement("h3");heading.textContent=item.title;
      const label=document.createElement("small");label.textContent=translation?"Available in PRYNCE reader":"Not currently connected to the PRYNCE reader";
      const action=document.createElement("button");action.type="button";action.textContent=translation?"Read now":"Not available";
      action.disabled=!translation;
      if(translation)action.addEventListener("click",()=>{
        el.bibleLanguage.value="all";renderTranslationChoices(translation.id);
        el.bibleTranslation.value=translation.id;localStorage.setItem("prynce-bible-translation",translation.id);state.autoPlayOnLoad=false;
        loadBooks().catch(error=>setStatus(error.message));
        $("read")?.scrollIntoView({behavior:"smooth"});
      });
      card.append(heading,label,action);host.appendChild(card);
    });
  }
  function renderTranslationChoices(preferredId) {
    const filter=el.bibleLanguage?.value||"all";
    state.visibleTranslations=state.translations.filter(t=>languageMatches(t,filter));
    const optionLabel=t=>(t.englishName||t.name)+" · "+(t.languageEnglishName||t.language||"")+" · "+t.shortName;
    addOptions(el.bibleTranslation,state.visibleTranslations,t=>t.id,optionLabel);
    addOptions(el.compareTranslation,state.translations,t=>t.id,optionLabel);
    const storedId=localStorage.getItem("prynce-bible-translation");
    const requestedId=preferredId||storedId||"eng_kjv";
    const chosen=state.visibleTranslations.find(t=>t.id===requestedId)||state.visibleTranslations.find(t=>t.id==="eng_kjv")||state.visibleTranslations.find(t=>t.id==="twi_asa")||state.visibleTranslations.find(t=>t.id==="twi_aka")||state.visibleTranslations.find(t=>t.id==="ENGWEBP")||state.visibleTranslations[0];
    const external=GHANA_EXTERNAL_LINKS[filter];
    const externalLink=$("ghanaExternalLink");
    if(externalLink){
      externalLink.hidden=!external;
      if(external){
        externalLink.href=external.url;
        externalLink.textContent=external.reader?"Open "+external.name+" Bible resource":"Browse Ghana Scripture catalogue for "+external.name;
        externalLink.setAttribute("aria-label",(external.reader?"Open":"Browse")+" "+external.name+" Bible resource in a new tab");
        externalLink.target="_blank";
        externalLink.rel="noopener noreferrer";
      }
    }
    if(chosen)el.bibleTranslation.value=chosen.id;
    else {
      const option=document.createElement("option");
      option.value="";
      option.textContent="Not available inside PRYNCE yet";
      el.bibleTranslation.append(option);
      if(external)setStatus(external.name+" Bible is available through its official free online reader. PRYNCE does not copy the copyrighted text without redistribution permission.");
      else setStatus("No edition for this language is currently in the verified open catalogue.");
    }
  }
  async function loadTranslations() {
    setStatus("Loading Bible translations and Ghanaian languages…");
    try{
      const data=state.lowDataMode?{translations:LOW_DATA_TRANSLATIONS}:await getJSON(API+"/available_translations.json");
      state.translations=(data.translations||[]).filter(t=>t.availableFormats?.includes("json")&&(t.license?.publicDomain===true||(t.license?.commercialUse==="allowed"&&t.license?.derivatives==="allowed"))).sort((a,b)=>(a.languageEnglishName||a.language||"").localeCompare(b.languageEnglishName||b.language||"")||a.englishName.localeCompare(b.englishName));
      renderTranslationChoices(localStorage.getItem("prynce-bible-translation")||"eng_kjv");
      renderFeaturedTranslations();
      if(!state.visibleTranslations.length)renderTranslationChoices("ENGWEBP");
      await loadBooks();
      const ghana=state.translations.filter(t=>["twi","gaa","fat","ewe","ada","nzi"].includes((t.language||"").toLowerCase())||/twi|akan|fante|ga bible|ewe|dangme|adangme|nzema|nzima/.test((t.englishName||"")+" "+(t.name||"")));
      setStatus(state.lowDataMode?state.translations.length+" compact low-data Bible editions ready, including "+ghana.length+" Ghanaian-language editions. Use the Ghana language centre for publisher readers and wider Scripture resources.":" "+state.translations.length+" free-to-use Bible editions loaded · "+ghana.length+" Ghanaian-language edition(s) with verified reuse terms. Use the language centre for other publisher editions and catalogue links.");
    }catch(error){
      let saved=[];
      try{saved=(await dbGetAll()).filter(item=>item.translation?.license?.publicDomain===true||(item.translation?.license?.commercialUse==="allowed"&&item.translation?.license?.derivatives==="allowed"));}catch{}
      // Always recover with the small, rights-checked catalogue. A failed
      // worldwide catalogue request must never leave the Bible selector blank.
      const fallback=[...LOW_DATA_TRANSLATIONS];
      for(const item of saved){
        const translation=item.translation||{id:item.id,name:item.id,englishName:item.id,shortName:item.id,availableFormats:["json"]};
        if(!fallback.some(entry=>entry.id===translation.id))fallback.push(translation);
      }
      state.translations=fallback;
      renderTranslationChoices(localStorage.getItem("prynce-bible-translation")||"eng_kjv");
      renderFeaturedTranslations();
      try{await loadBooks();}catch(bookError){setStatus("Bible editions are ready. Chapter catalogue is temporarily unavailable; check your connection or open a saved chapter. "+bookError.message);return;}
      setStatus("Compact free Bible catalogue ready · "+fallback.length+" editions. The worldwide catalogue can be retried when your connection is stable. "+(error?.message||""));
    }
  }
  async function searchReference(reference) {
    const match=reference.trim().match(/^(.+?)\s+(\d+)(?::(\d+)(?:-(\d+))?)?$/);
    if(!match){
      const full=state.fullBible||await dbGet(el.bibleTranslation.value);
      if(!full?.downloadedAt){setStatus("Search by verse reference, or download the complete Bible to search every verse offline.");return;}
      state.fullBible=full;
      const term=reference.trim().toLocaleLowerCase();
      if(!term){setStatus("Enter a word or phrase to search.");return;}
      const results=[];
      for(const book of full.books||[]){
        for(const entry of book.chapters||[]){
          const chapter=entry.chapter||entry;
          for(const verse of chapter.content||[]){
            if(verse.type!=="verse")continue;
            const verseValue=verse.text??(verse.content||[]).map(part=>typeof part==="string"?part:(part?.text||part?.heading||"")).join("");
            if(verseValue.toLocaleLowerCase().includes(term)){
              results.push({book:book.commonName||book.name,chapter:chapter.number,verse:verse.number,text:verseValue});
            }
          }
        }
      }
      el.verseList.replaceChildren();
      results.slice(0,200).forEach(item=>{
        const row=document.createElement("article");row.className="verse-item";
        const number=document.createElement("span");number.className="verse-number";number.textContent=String(item.verse);
        const verse=document.createElement("p");verse.className="verse-text";verse.textContent=item.text;
        const label=document.createElement("button");label.type="button";label.className="verse-open";label.textContent="Open "+item.book+" "+item.chapter+":"+item.verse;label.addEventListener("click",()=>searchReference(item.book+" "+item.chapter+":"+item.verse));
        const buttons=document.createElement("div");buttons.className="verse-buttons";buttons.appendChild(label);
        row.append(number,verse,buttons);el.verseList.appendChild(row);
      });
      setStatus(results.length+" matches found in downloaded "+(full.translation?.englishName||el.bibleTranslation.value)+" Bible. "+(results.length>200?"Showing the first 200.":""));
      return;
    }
    const bookName=match[1].toLowerCase().replace(/\s+/g," ");
    const book=state.books.find(b=>(b.commonName||b.name).toLowerCase()===bookName||(b.shortName||"").toLowerCase()===bookName)||Object.entries(BOOK_NAMES).map(([id,name])=>({id,name})).find(b=>b.name.toLowerCase()===bookName);
    if(!book){setStatus("That book is not available in the selected translation.");return;}
    el.bibleBook.value=book.id;
    const selectedBook=state.books.find(b=>b.id===book.id);
    const chapterNumbers=Array.from({length:selectedBook?.numberOfChapters||1},(_,i)=>i+1);
    addOptions(el.bibleChapter,chapterNumbers,n=>String(n),n=>String(n));
    el.bibleChapter.value=String(Math.min(Number(match[2]),selectedBook?.numberOfChapters||1));
    state.chapterNumber=Number(el.bibleChapter.value);
    await loadChapter();
    if(match[3]){const verseNumber=Number(match[3]);const target=[...el.verseList.querySelectorAll(".verse-item")].find(row=>row.querySelector(".verse-number")?.textContent===String(verseNumber));target?.scrollIntoView({behavior:"smooth",block:"center"});if(match[4])setStatus(reference+" · displaying chapter; requested range "+match[3]+"–"+match[4]+".");}
  }
  async function compareChapter() {
    const other=el.compareTranslation.value;if(!other||other===el.bibleTranslation.value){setStatus("Choose a different translation to compare.");return;}
    setStatus("Loading parallel translation…");
    try{
      const data=await getJSON(API+"/"+encodeURIComponent(other)+"/"+encodeURIComponent(state.book)+"/"+state.chapterNumber+".simple.json");
      const left=state.chapter?.chapter?.content?.filter(v=>v.type==="verse")||[];
      const right=data.chapter?.content?.filter(v=>v.type==="verse")||[];
      const toVerseText=v=>v.text??(v.content||[]).map(part=>typeof part==="string"?part:(part?.text||part?.heading||"")).join("");
      const rightMap=new Map(right.map(v=>[v.number,toVerseText(v)]));
      el.verseList.replaceChildren();
      left.forEach(v=>{
        const row=document.createElement("div");row.className="compare-row";
        [[state.translation,toVerseText(v)],[other,rightMap.get(v.number)||"Verse unavailable in this edition."]].forEach(([name,verseText])=>{
          const cell=document.createElement("div");cell.className="compare-cell";const label=document.createElement("small");label.textContent=name+" · "+v.number;const p=document.createElement("p");p.textContent=verseText;cell.append(label,p);row.appendChild(cell);
        });el.verseList.appendChild(row);
      });
      setStatus("Side-by-side comparison · "+state.book+" "+state.chapterNumber+" · "+state.translation+" vs "+other);
    }catch(error){setStatus("Could not compare this edition: "+error.message);}
  }
  document.addEventListener("prynce:open-edition",event=>{
    const id=event.detail?.id;
    const translation=state.translations.find(item=>item.id===id);
    if(!translation){setStatus("This edition is not connected to the reader's JSON text catalogue.");return;}
    el.bibleLanguage.value="all";
    renderTranslationChoices(id);
    el.bibleTranslation.value=id;
    localStorage.setItem("prynce-bible-translation",id);
    state.autoPlayOnLoad=true;
    loadBooks().catch(error=>{state.autoPlayOnLoad=false;setStatus("Could not open this edition: "+error.message);});
    $("read")?.scrollIntoView({behavior:"smooth"});
    $("listen")?.setAttribute("data-active-edition",id);
  });
  el.menuToggle?.addEventListener("click",()=>{const open=el.mainNav.classList.toggle("open");el.menuToggle.setAttribute("aria-expanded",String(open));});
  el.mainNav?.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>{el.mainNav.classList.remove("open");el.menuToggle?.setAttribute("aria-expanded","false");}));
  if(el.year)el.year.textContent=new Date().getFullYear();
  if(el.lowDataMode){el.lowDataMode.checked=state.lowDataMode;el.lowDataMode.addEventListener("change",()=>{state.lowDataMode=el.lowDataMode.checked;localStorage.setItem("prynce-low-data-mode",String(state.lowDataMode));window.location.reload();});}
  el.bibleLanguage?.addEventListener("change",()=>{const previous=el.bibleTranslation.value;renderTranslationChoices(previous);if(state.visibleTranslations.length){state.autoPlayOnLoad=true;loadBooks().catch(e=>{state.autoPlayOnLoad=false;setStatus(e.message);});}else{state.loadGeneration++;state.chapterGeneration++;state.autoPlayOnLoad=false;state.books=[];state.fullBible=null;}});
  el.bibleTranslation?.addEventListener("change",()=>{localStorage.setItem("prynce-bible-translation",el.bibleTranslation.value);state.autoPlayOnLoad=true;loadBooks().catch(e=>{state.autoPlayOnLoad=false;setStatus(e.message);});});
  el.bibleBook?.addEventListener("change",()=>{const book=state.books.find(b=>b.id===el.bibleBook.value);const chapters=Array.from({length:book?.numberOfChapters||1},(_,i)=>i+1);addOptions(el.bibleChapter,chapters,n=>String(n),n=>String(n));loadChapterWithAudio().catch(e=>setStatus(e.message));});
  el.bibleChapter?.addEventListener("change",()=>loadChapterWithAudio().catch(e=>setStatus(e.message)));
  el.loadChapter?.addEventListener("click",()=>loadChapterWithAudio().catch(e=>setStatus(e.message)));
  el.verseSearch?.addEventListener("submit",event=>{event.preventDefault();searchReference(el.verseReference.value).catch(e=>setStatus(e.message));});
  el.compareButton?.addEventListener("click",compareChapter);
  el.downloadTranslation?.addEventListener("click",async()=>{
    const id=el.bibleTranslation.value;
    el.downloadTranslation.disabled=true;el.downloadTranslation.textContent="Downloading…";
    setStatus("Downloading the complete "+id+" Bible. Keep this page open and stay connected…");
    try{
      if(navigator.connection?.saveData||["slow-2g","2g","3g"].includes(navigator.connection?.effectiveType||"")){
        const proceed=window.confirm("Downloading a complete Bible can use a lot of mobile data. For low data, cancel and use Save chapter instead. Continue with the full download?");
        if(!proceed){el.downloadTranslation.textContent="Download full Bible (Wi-Fi)";setStatus("Full Bible download cancelled. You can still read chapters online and save individual chapters for offline use.");return;}
      }
      const response=await fetch(API+"/"+encodeURIComponent(id)+"/complete.simple.json");
      if(!response.ok)throw new Error("Full edition download unavailable ("+response.status+").");
      const complete=await response.json();
      if(!complete.books?.length)throw new Error("The provider returned no Bible books.");
      await dbPut({id,downloadedAt:new Date().toISOString(),translation:complete.translation,books:complete.books});
      state.fullBible={id,translation:complete.translation,books:complete.books};
      setStatus("Full offline Bible saved: "+complete.translation.englishName+" · "+complete.books.length+" books. Word search and chapter reading now work offline on this device.");
      el.downloadTranslation.textContent="✓ Full Bible saved";
      await loadChapter(false);
    }catch(error){setStatus("Full Bible download failed: "+error.message);el.downloadTranslation.textContent="Retry full Bible download";}
    finally{el.downloadTranslation.disabled=false;}
  });
  el.saveOffline?.addEventListener("click",async()=>{if(!state.chapter){setStatus("Open a chapter before saving it.");return;}try{await dbPutChapter(cacheKey(state.translation,state.book,state.chapterNumber),state.chapter);setStatus("Saved "+state.book+" "+state.chapterNumber+" for offline reading on this device.");el.saveOffline.textContent="✓ Saved offline";}catch{setStatus("Device storage is unavailable or full. Try clearing some app storage.");}});
  el.previousChapter?.addEventListener("click",()=>{if(Number(el.bibleChapter.value)>1){el.bibleChapter.value=Number(el.bibleChapter.value)-1;loadChapterWithAudio().catch(e=>setStatus(e.message));}});
  el.nextChapter?.addEventListener("click",()=>{advanceChapter().catch(e=>setStatus(e.message));});
  el.fontDown?.addEventListener("click",()=>{state.fontSize=Math.max(14,state.fontSize-1);el.verseList.querySelectorAll(".verse-text").forEach(p=>p.style.fontSize=state.fontSize+"px");});
  el.fontUp?.addEventListener("click",()=>{state.fontSize=Math.min(28,state.fontSize+1);el.verseList.querySelectorAll(".verse-text").forEach(p=>p.style.fontSize=state.fontSize+"px");});
  el.playChapterAudio?.addEventListener("click",()=>{if(el.chapterAudioVoice.value&&el.prynceAudio){stopSpeech();el.prynceAudio.src=el.chapterAudioVoice.value;el.prynceAudio.play().then(()=>{if(el.playerStatus)el.playerStatus.textContent="Playing chapter narration in the PRYNCE Player.";}).catch(()=>setStatus("Audio could not start. Press play in the player or check your connection."));}});
  $("speakChapter")?.addEventListener("click",()=>{if(state.chapterData)speakChapter(state.chapterData,selectedTranslation());});
  $("pauseSpeaking")?.addEventListener("click",()=>{if(!("speechSynthesis" in window)||!state.speechActive)return;if(window.speechSynthesis.paused){window.speechSynthesis.resume();state.speechPaused=false;$("pauseSpeaking").textContent="Pause reading";if(el.playerStatus)el.playerStatus.textContent="Bible reading resumed.";}else{window.speechSynthesis.pause();state.speechPaused=true;$("pauseSpeaking").textContent="Resume reading";if(el.playerStatus)el.playerStatus.textContent="Bible reading paused. Tap Resume reading to continue.";}});
  $("stopSpeaking")?.addEventListener("click",()=>{stopSpeech();if(el.playerStatus)el.playerStatus.textContent="Reading stopped.";});
  el.prynceAudio?.addEventListener("play",stopSpeech);
  let localAudioUrl=null;
  el.audioFile?.addEventListener("change",()=>{const file=el.audioFile.files?.[0];if(!file)return;if(localAudioUrl)URL.revokeObjectURL(localAudioUrl);localAudioUrl=URL.createObjectURL(file);el.prynceAudio.src=localAudioUrl;el.prynceAudio.load();if(el.playerStatus)el.playerStatus.textContent="Ready: "+file.name;});
  el.loadAudio?.addEventListener("click",()=>{try{const url=new URL(el.audioUrl.value.trim());if(!["http:","https:"].includes(url.protocol))throw Error();el.prynceAudio.src=url.href;el.prynceAudio.load();if(el.playerStatus)el.playerStatus.textContent="Audio loaded. Press play."; }catch{if(el.playerStatus)el.playerStatus.textContent="Enter a valid direct audio URL."; }});
  el.prynceAudio?.addEventListener("ended",()=>{if(state.autoContinue)advanceChapter().catch(error=>{if(el.playerStatus)el.playerStatus.textContent="Next chapter could not load: "+error.message;});});
  el.prynceAudio?.addEventListener("error",()=>{if(el.playerStatus)el.playerStatus.textContent="Audio unavailable or unsupported. Try another narration."});
  el.prynceAudio?.addEventListener("waiting",()=>{if(el.playerStatus)el.playerStatus.textContent="Buffering chapter audio… Your connection may be slow. Saved Scripture remains available offline."});
  el.prynceAudio?.addEventListener("stalled",()=>{if(el.playerStatus)el.playerStatus.textContent="Audio stream has stalled. Wait a moment or choose another narration; downloaded chapters still work offline."});
  el.prynceAudio?.addEventListener("playing",()=>{if(el.playerStatus)el.playerStatus.textContent="Chapter audio is playing."});
  const playbackSpeed=$("playbackSpeed");
  if(playbackSpeed){playbackSpeed.value=String(state.speechRate);if(el.prynceAudio)el.prynceAudio.playbackRate=state.speechRate;playbackSpeed.addEventListener("change",()=>{const rate=Number(playbackSpeed.value);if(!Number.isFinite(rate)||rate<0.5||rate>2)return;state.speechRate=rate;localStorage.setItem("prynce-playback-speed",String(rate));if(el.prynceAudio)el.prynceAudio.playbackRate=rate;if(el.playerStatus)el.playerStatus.textContent="Playback speed set to "+rate+"× for audio and spoken Scripture.";});}
  const continuousToggle=$("continuousBibleReading");
  if(continuousToggle){continuousToggle.checked=state.autoContinue;continuousToggle.addEventListener("change",()=>{state.autoContinue=continuousToggle.checked;localStorage.setItem("prynce-continuous-reading",String(state.autoContinue));if(el.playerStatus)el.playerStatus.textContent=state.autoContinue?"Automatic chapter continuation is on.":"Automatic chapter continuation is off.";});}
  const shareVerseCard=$("shareVerseCard");
  shareVerseCard?.addEventListener("click",async()=>{
    const payload="He left the 99 to find me. Inspired by Luke 15:1–7. — PRYNCE BIBLE";
    try{
      if(navigator.share) await navigator.share({title:"PRYNCE BIBLE · The lost sheep",text:payload});
      else if(navigator.clipboard){await navigator.clipboard.writeText(payload);shareVerseCard.textContent="Copied ✓";}
      else if(el.playerStatus)el.playerStatus.textContent=payload;
    }catch(error){if(error?.name!=="AbortError"&&el.playerStatus)el.playerStatus.textContent="Sharing is not available on this device.";}
  });
  // Paint a usable Bible selector immediately, before any network or IndexedDB work.
  state.translations=LOW_DATA_TRANSLATIONS;
  renderTranslationChoices("eng_kjv");
  renderFeaturedTranslations();
  loadTranslations().then(async()=>{state.fullBible=await dbGet(el.bibleTranslation.value);if(state.fullBible?.downloadedAt){el.downloadTranslation.textContent="✓ Full Bible saved";setStatus("Your downloaded Bible is ready for offline reading.");}}).catch(error=>setStatus("Scripture catalogue unavailable: "+error.message));
  let installPrompt=null;
  const installButton=$("installApp");
  window.addEventListener("beforeinstallprompt",event=>{event.preventDefault();installPrompt=event;if(installButton)installButton.hidden=false;});
  installButton?.addEventListener("click",async()=>{if(!installPrompt){if(el.playerStatus)el.playerStatus.textContent="Use your browser menu and choose Add to Home screen to install PRYNCE BIBLE.";return;}installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;installButton.hidden=true;});
  window.addEventListener("appinstalled",()=>{if(installButton)installButton.hidden=true;if(el.playerStatus)el.playerStatus.textContent="PRYNCE BIBLE installed on this device.";});
  if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./prynce-sw.js",{scope:"./",updateViaCache:"none"}).catch(()=>{}));
})();
