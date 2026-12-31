(()=> {
  "use strict";
  const video = document.getElementById("featuredScriptureVideo");
  const play = document.getElementById("loadFeaturedScriptureVideo");
  if (video && play && !video.dataset.ready) {
    video.dataset.ready = "true";
    play.addEventListener("click", async () => {
      const source = video.querySelector("source[data-src]");
      if (source && !source.src) {
        source.src = source.dataset.src;
        source.removeAttribute("data-src");
        video.load();
      }
      try {
        await video.play();
        play.textContent = "▶ Playing · What Is the Bible?";
      } catch (error) {
        play.textContent = "Open publisher video";
        window.open("https://bibleproject.com/videos/what-is-bible/", "_blank", "noopener");
      }
    });
    video.addEventListener("play", () => play.textContent = "▶ Playing · What Is the Bible?");
    video.addEventListener("pause", () => play.textContent = "▶ Resume featured video");
    video.addEventListener("ended", () => play.textContent = "▶ Replay featured video");
    video.addEventListener("error", () => {
      play.textContent = "Open official video at BibleProject";
      play.onclick = () => window.open("https://bibleproject.com/videos/what-is-bible/", "_blank", "noopener");
    });
  }

  const frame = document.getElementById("churchLiveFrame");
  const empty = document.getElementById("churchPlayerEmpty");
  const title = document.getElementById("churchPlayerTitle");
  const status = document.getElementById("churchPlayerStatus");
  const official = document.getElementById("churchOpenOfficial");
  const number = document.getElementById("churchChannelNumber");
  const channelStatus = document.getElementById("churchChannelStatus");
  const previous = document.getElementById("churchPreviousChannel");
  const next = document.getElementById("churchNextChannel");
  const search = document.getElementById("churchChannelSearch");
  const remote = document.getElementById("churchTVRemote");
  const allChannels = [...document.querySelectorAll("#churchCardGrid .church-load-stream")];
  let channels = allChannels.slice();
  let active = -1;

  function updateControls() {
    if (number) number.textContent = "CH " + (active < 0 ? "—" : String(active + 1).padStart(2, "0")) + " / " + String(channels.length).padStart(2, "0");
    [previous, next].forEach(button => { if (button) button.disabled = channels.length < 2; });
  }

  function tune(index) {
    if (!channels.length || !frame || !empty) return;
    active = (index + channels.length) % channels.length;
    const button = channels[active];
    const channel = button.dataset.channelId || "";
    const name = button.dataset.churchName || "Church broadcast";
    const url = button.dataset.officialUrl || "#";

    channels.forEach((item, i) => {
      item.setAttribute("aria-pressed", String(i === active));
      item.classList.toggle("is-tuned", i === active);
    });

    title.textContent = name;
    official.href = url;
    official.textContent = "Open official broadcaster ↗";
    if (channel) {
      frame.hidden = false;
      empty.hidden = true;
      frame.src = "https://www.youtube-nocookie.com/embed/live_stream?channel=" + encodeURIComponent(channel) + "&autoplay=0";
      frame.title = name + " public live stream";
      frame.setAttribute("aria-label", name + " public live stream");
      status.textContent = "Loading the public channel. Live playback depends on the broadcaster currently streaming and allowing embeds. If the player is unavailable, use the official broadcaster link.";
    } else {
      frame.removeAttribute("src");
      frame.hidden = true;
      empty.hidden = false;
      const strong = empty.querySelector("strong");
      const small = empty.querySelector("small");
      if (strong) strong.textContent = name + " · Official player";
      if (small) small.textContent = "This broadcaster hosts its own viewing service. Use Open official broadcaster to watch.";
      status.textContent = "This channel is connected to its official service. Playback is hosted by the church, not copied into PRYNCE.";
    }
    if (channelStatus) channelStatus.textContent = "Tuned to " + name + " · availability follows the official broadcaster.";
    updateControls();
  }

  function applySearch() {
    const query = (search?.value || "").trim().toLocaleLowerCase();
    allChannels.forEach(button => {
      const card = button.closest(".church-stream-card");
      if (card) card.hidden = !!query && !card.textContent.toLocaleLowerCase().includes(query);
    });
    channels = allChannels.filter(button => {
      const card = button.closest(".church-stream-card");
      return !card || !card.hidden;
    });
    active = -1;
    if (frame) frame.removeAttribute("src");
    if (empty) {
      empty.hidden = false;
      const strong = empty.querySelector("strong");
      const small = empty.querySelector("small");
      if (strong) strong.textContent = channels.length ? "Choose a church below" : "No matching church found";
      if (small) small.textContent = "Search official church and ministry channels.";
    }
    if (title) title.textContent = "Choose a church broadcast";
    if (status) status.textContent = channels.length ? "Select a channel to load its public broadcast." : "Try another church or ministry name.";
    if (channelStatus) channelStatus.textContent = channels.length + " channels match your search.";
    updateControls();
  }

  allChannels.forEach(button => button.addEventListener("click", () => {
    const index = channels.indexOf(button);
    if (index >= 0) tune(index);
  }));

  search?.addEventListener("input", applySearch);

  document.querySelectorAll("#churchLiveHub .church-watchnight-event .church-load-stream").forEach(button => {
    button.addEventListener("click", () => {
      const id = button.dataset.channelId || "";
      const url = button.dataset.officialUrl || "";
      let index = channels.findIndex(item => id ? item.dataset.channelId === id : !!url && item.dataset.officialUrl === url);
      if (index < 0 && search) {
        search.value = "";
        applySearch();
        index = channels.findIndex(item => id ? item.dataset.channelId === id : !!url && item.dataset.officialUrl === url);
      }
      if (index >= 0) tune(index);
      else {
        title.textContent = button.dataset.churchName || "Official church service";
        if (url) {
          official.href = url;
          status.textContent = "This event opens the church’s official service. It is not yet registered as a directory channel.";
          window.open(url, "_blank", "noopener");
        }
      }
    });
  });

  previous?.addEventListener("click", () => tune(active < 0 ? channels.length - 1 : active - 1));
  next?.addEventListener("click", () => tune(active < 0 ? 0 : active + 1));

  remote?.addEventListener("keydown", event => {
    if (event.target instanceof HTMLElement && /^(INPUT|BUTTON|TEXTAREA|SELECT)$/.test(event.target.tagName)) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      tune(active < 0 ? channels.length - 1 : active - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      tune(active < 0 ? 0 : active + 1);
    }
  });

  updateControls();
})();