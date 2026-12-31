/* PRYNCE BIBLE — accessible simple mode for young and first-time readers. */
(() => {
  "use strict";
  const KEY = "prynce-simple-home-v2";
  const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  function readPreference() {
    try { return localStorage.getItem(KEY) !== "false"; }
    catch (_) { return true; }
  }
  function savePreference(value) {
    try { localStorage.setItem(KEY, String(value)); } catch (_) {}
  }
  function init() {
    const home = document.getElementById("easyStart");
    const inner = home?.querySelector(".easy-start-inner");
    if (!inner || document.getElementById("homeModeToggle")) return;
    let simple = readPreference();
    document.body.classList.toggle("prynce-simple-mode", simple);
    const panel = document.createElement("div");
    panel.className = "home-mode-tools";
    const message = document.createElement("p");
    message.textContent = "Big, clear buttons keep Bible reading simple. Grown-up study tools are still here when you need them.";
    const toggle = document.createElement("button");
    toggle.id = "homeModeToggle";
    toggle.type = "button";
    toggle.setAttribute("aria-pressed", String(simple));
    const applyPageVisibility = () => {
      document.querySelectorAll("main > section").forEach(section => {
        if (["read", "listen", "founderProfile", "easyStart"].includes(section.id)) return;
        section.hidden = simple;
      });
    };
    const update = () => {
      document.body.classList.toggle("prynce-simple-mode", simple);
      applyPageVisibility();
      toggle.textContent = simple ? "Show all Bible tools" : "Keep it simple";
      toggle.setAttribute("aria-pressed", String(simple));
      toggle.setAttribute("aria-label", simple ? "Show all Bible tools and study features" : "Show the simple Bible home");
      savePreference(simple);
    };
    toggle.addEventListener("click", () => {
      simple = !simple;
      update();
      if (reduceMotion) home.scrollIntoView({behavior:"auto",block:"start"});
    });
    panel.append(message, toggle);
    const heading = inner.querySelector(".easy-start-heading");
    if (heading) heading.insertAdjacentElement("afterend", panel);
    else inner.prepend(panel);
    update();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, {once:true});
  else init();
})();
