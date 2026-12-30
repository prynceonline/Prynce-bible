/* PRYNCE BIBLE — verified Scripture inspiration videos and continuous reading controls. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const videos = [
    {id:"W9fR7sHw9Y8",title:"The Good Life Jesus Promises",reference:"Matthew 5:3-16",description:"BibleProject visual commentary on the Beatitudes, salt and light.",source:"BibleProject · Verified channel"},
    {id:"G-2e9mMf7E8",title:"The Gospel of John · Chapters 1–12",reference:"John 1:1-18",description:"BibleProject overview of the Gospel of John and Jesus as the Word.",source:"BibleProject · Verified channel"},
    {id:"Xd_n-2Bg3Fo",title:"What Does Jesus Do with His Authority?",reference:"Mark 1:21-28",relatedReferences:["Luke 9:1-2"],description:"Jesus redefines authority and shares power with his followers so they can form a family shaped by love.",source:"BibleProject · Verified channel"},
    {id:"1_JMZNIWybs",title:"What Is the Spirit of God?",reference:"Acts 1:8",relatedReferences:["Acts 2:1-4"],description:"Follow the Spirit through Scripture and explore how God's Spirit empowers people for God's work.",source:"BibleProject · Verified channel"}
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
    const ref=document.createElement("button");ref.type="button";ref.className="inspiration-reference";ref.textContent=video.reference;ref.setAttribute("aria-label","Open Scripture "+video.reference);ref.addEventListener("click",()=>{const input=$("verseReference");if(input){input.value=video.reference;$("verseSearch")?.requestSubmit();$("read")?.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});}});
    const desc=document.createElement("p");desc.textContent=video.description;
    const source=document.createElement("small");source.textContent=video.source;
    const watch=document.createElement("button");watch.type="button";watch.textContent="▶ Watch verified video";watch.addEventListener("click",()=>loadVideo(video));
    const read=document.createElement("button");read.type="button";read.className="inspiration-read";read.textContent="Read Scripture";read.addEventListener("click",()=>{
      const input=$("verseReference");if(input){input.value=video.reference; $("verseSearch")?.requestSubmit();$("read")?.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});}
    });
    card.append(heading,ref,desc,source,watch,read);
    (video.relatedReferences||[]).forEach(reference=>{const related=document.createElement("button");related.type="button";related.className="inspiration-reference";related.textContent="📖 "+reference;related.setAttribute("aria-label","Open Scripture "+reference);related.addEventListener("click",()=>{const input=$("verseReference");if(input){input.value=reference;$("verseSearch")?.requestSubmit();$("read")?.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});}});card.insertBefore(related,desc);});
    grid?.append(card);

  });
})();