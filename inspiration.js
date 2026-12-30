/* PRYNCE BIBLE — verified Scripture inspiration videos and continuous reading controls. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const videos = [
    {id:"W9fR7sHw9Y8",title:"The Good Life Jesus Promises",reference:"Matthew 5:3–16",description:"BibleProject visual commentary on the Beatitudes, salt and light.",source:"BibleProject · Verified channel"},
    {id:"G-2e9mMf7E8",title:"The Gospel of John · Chapters 1–12",reference:"John 1:1–18",description:"BibleProject overview of the Gospel of John and Jesus as the Word.",source:"BibleProject · Official video"}
  ];
  const grid=$("inspirationVideoGrid"), player=$("inspirationVideoPlayer"), title=$("inspirationVideoTitle"), caption=$("inspirationVideoCaption");
  function loadVideo(video){
    if(!player||!video)return;
    player.innerHTML="";
    const frame=document.createElement("iframe");
    frame.src="https://www.youtube-nocookie.com/embed/"+encodeURIComponent(video.id)+"?autoplay=1&rel=0";
    frame.title=video.title+" — "+video.reference;
    frame.loading="lazy";
    frame.allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    frame.allowFullscreen=true;
    player.append(frame);
    if(title)title.textContent=video.title;
    if(caption)caption.textContent=video.reference+" · "+video.description+" · "+video.source;
  }
  videos.forEach((video,index)=>{
    const card=document.createElement("article");card.className="inspiration-video-card";
    const heading=document.createElement("h3");heading.textContent=video.title;
    const ref=document.createElement("p");ref.className="inspiration-reference";ref.textContent=video.reference;
    const desc=document.createElement("p");desc.textContent=video.description;
    const source=document.createElement("small");source.textContent=video.source;
    const watch=document.createElement("button");watch.type="button";watch.textContent="▶ Watch verified video";watch.addEventListener("click",()=>loadVideo(video));
    const read=document.createElement("button");read.type="button";read.className="inspiration-read";read.textContent="Read Scripture";read.addEventListener("click",()=>{
      const input=$("verseReference");if(input){input.value=video.reference; $("verseSearch")?.requestSubmit();$("read")?.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});}
    });
    card.append(heading,ref,desc,source,watch,read);grid?.append(card);
    if(index===0)loadVideo(video);
  });
  const auto=$("continuousBibleReading"),audio=$("prynceAudio"),status=$("playerStatus");
  if(auto){
    auto.checked=localStorage.getItem("prynce-continuous-reading")==="true";
    auto.addEventListener("change",()=>{localStorage.setItem("prynce-continuous-reading",String(auto.checked));if(status)status.textContent=auto.checked?"Continuous Bible reading is on. The next chapter will load after the current narration.":"Continuous Bible reading is off.";});
  }
  audio?.addEventListener("ended",()=>{
    if(!auto?.checked)return;
    const chapter=$("bibleChapter"),before=chapter?.value;
    if(status)status.textContent="Chapter finished. Loading the next chapter…";
    $("nextChapter")?.click();
    window.setTimeout(()=>{
      if(chapter?.value===before&&status)status.textContent="You have reached the end of this book. Choose another book to continue reading.";
    },1800);
  });
})();