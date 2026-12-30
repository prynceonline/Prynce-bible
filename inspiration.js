/* PRYNCE BIBLE — publisher-checked Scripture inspiration videos. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  // Each embedded video was checked against the verified BibleProject YouTube channel.
  // Unverified legacy IDs were removed rather than presented as confirmed videos.
  const videos = [
    {
      id: "Xd_n-2Bg3Fo",
      title: "What Does Jesus Do with His Authority?",
      reference: "Mark 1:21-28",
      relatedReferences: ["Luke 9:1-2"],
      description: "Jesus redefines authority as loving service and shares his mission with his followers.",
      source: "BibleProject · Verified channel",
      sourceUrl: "https://www.youtube.com/watch?v=Xd_n-2Bg3Fo"
    },
    {
      id: "1_JMZNIWybs",
      title: "What (or Who) Is the Spirit of God?",
      reference: "Acts 1:8",
      relatedReferences: ["Acts 2:1-4"],
      description: "Explore how God's Spirit empowers people for God's work and renews creation.",
      source: "BibleProject · Verified channel",
      sourceUrl: "https://www.youtube.com/watch?v=1_JMZNIWybs"
    }
  ];
  const grid = $("inspirationVideoGrid");
  const player = $("inspirationVideoPlayer");
  const title = $("inspirationVideoTitle");
  const caption = $("inspirationVideoCaption");

  function openScripture(reference) {
    const input = $("verseReference");
    if (!input) return;
    input.value = reference;
    $("verseSearch")?.requestSubmit();
    $("read")?.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
    });
  }

  function loadVideo(video) {
    if (!player || !video) return;
    player.replaceChildren();
    const frame = document.createElement("iframe");
    frame.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(video.id) + "?autoplay=1&rel=0";
    frame.title = video.title + " — " + video.reference;
    frame.loading = "lazy";
    frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    frame.allowFullscreen = true;
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    player.append(frame);
    if (title) title.textContent = video.title;
    if (caption) caption.textContent = video.reference + " · " + video.description + " · " + video.source;
  }

  if (!grid) return;
  grid.replaceChildren();
  videos.forEach(video => {
    const card = document.createElement("article");
    card.className = "inspiration-video-card";

    const heading = document.createElement("h3");
    heading.textContent = video.title;

    const ref = document.createElement("button");
    ref.type = "button";
    ref.className = "inspiration-reference";
    ref.textContent = video.reference;
    ref.setAttribute("aria-label", "Open Scripture " + video.reference);
    ref.addEventListener("click", () => openScripture(video.reference));

    const desc = document.createElement("p");
    desc.textContent = video.description;

    const source = document.createElement("small");
    source.textContent = video.source + " · ";
    const sourceLink = document.createElement("a");
    sourceLink.href = video.sourceUrl;
    sourceLink.target = "_blank";
    sourceLink.rel = "noopener noreferrer";
    sourceLink.textContent = "View original";
    source.append(sourceLink);

    const watch = document.createElement("button");
    watch.type = "button";
    watch.textContent = "▶ Watch verified video";
    watch.addEventListener("click", () => loadVideo(video));

    const read = document.createElement("button");
    read.type = "button";
    read.className = "inspiration-read";
    read.textContent = "Read Scripture";
    read.addEventListener("click", () => openScripture(video.reference));

    card.append(heading, ref, desc, source, watch, read);
    (video.relatedReferences || []).forEach(reference => {
      const related = document.createElement("button");
      related.type = "button";
      related.className = "inspiration-reference";
      related.textContent = "📖 " + reference;
      related.setAttribute("aria-label", "Open Scripture " + reference);
      related.addEventListener("click", () => openScripture(reference));
      card.insertBefore(related, desc);
    });
    grid.append(card);
  });
})();
