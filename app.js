const menuToggle = document.getElementById("menuToggle");
const mainNav = document.getElementById("mainNav");
if (menuToggle && mainNav) {
  menuToggle.addEventListener("click", () => {
    const open = mainNav.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(open));
  });
  mainNav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
    mainNav.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
  }));
}
document.getElementById("year").textContent = new Date().getFullYear();
const audio = document.getElementById("prynceAudio");
const audioFile = document.getElementById("audioFile");
const audioUrl = document.getElementById("audioUrl");
const loadAudio = document.getElementById("loadAudio");
const playerStatus = document.getElementById("playerStatus");
let localAudioUrl = null;
if (audioFile && audio) {
  audioFile.addEventListener("change", () => {
    const file = audioFile.files && audioFile.files[0];
    if (!file) return;
    if (localAudioUrl) URL.revokeObjectURL(localAudioUrl);
    localAudioUrl = URL.createObjectURL(file);
    audio.src = localAudioUrl;
    audio.load();
    if (playerStatus) playerStatus.textContent = "Ready: " + file.name;
  });
}
if (loadAudio && audio && audioUrl) {
  loadAudio.addEventListener("click", () => {
    const value = audioUrl.value.trim();
    try {
      const parsed = new URL(value);
      if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("Use an HTTP or HTTPS audio URL.");
      audio.src = parsed.href;
      audio.load();
      if (playerStatus) playerStatus.textContent = "Audio source loaded. Press play to listen.";
    } catch (error) {
      if (playerStatus) playerStatus.textContent = "Enter a valid direct HTTPS or HTTP audio file URL.";
    }
  });
}
if (audio) audio.addEventListener("error", () => {
  if (playerStatus) playerStatus.textContent = "This audio could not be played. Check the link, format, access and provider permissions.";
});
