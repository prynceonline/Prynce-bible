/* PRYNCE BIBLE — complete ecosystem is visible by default. */
(() => {
  "use strict";
  function init() {
    document.body.classList.remove("prynce-simple-mode");
    document.querySelectorAll("main > section").forEach(section => {
      section.hidden = false;
    });
    const home = document.getElementById("easyStart");
    const inner = home?.querySelector(".easy-start-inner");
    if (!inner || inner.querySelector(".home-mode-tools")) return;
    const panel = document.createElement("aside");
    panel.className = "home-mode-tools";
    panel.setAttribute("aria-label", "Complete PRYNCE BIBLE ecosystem");
    const message = document.createElement("p");
    message.textContent = "Your complete Bible ecosystem is open: Scripture, editions, listening, videos, church broadcasts, study tools and reading progress.";
    const links = document.createElement("nav");
    links.className = "home-ecosystem-shortcuts";
    links.setAttribute("aria-label", "Explore every PRYNCE BIBLE section");
    [
      ["Editions", "#featuredTranslations"],
      ["Videos", "#scriptureVideos"],
      ["Church TV", "#churchLiveHub"],
      ["Study", "#studyWorkspace"],
      ["Progress", "#growthDashboard"]
    ].forEach(([label, href]) => {
      const link = document.createElement("a");
      link.href = href;
      link.textContent = label;
      links.appendChild(link);
    });
    panel.append(message, links);
    const heading = inner.querySelector(".easy-start-heading");
    if (heading) heading.insertAdjacentElement("afterend", panel);
    else inner.prepend(panel);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
