/** Smaller features: app install, read-aloud, print, copy link, offline service worker. */
import { $, getLang, restoreLabel, t } from "./i18n.js";
import { copyText } from "./ui.js";

const SITE_URL = "https://skillpromotionfee.chandanshakya.com.np";

function initInstall() {
  const btn = $("installApp");
  let prompt = null;
  const installed = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const hide = () => { btn.hidden = true; prompt = null; };
  if (installed()) btn.hidden = true;
  addEventListener("appinstalled", hide);
  addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    prompt = e;
    if (!installed()) btn.hidden = false;
  });
  btn.addEventListener("click", async () => {
    if (!prompt) return;
    prompt.prompt();
    await prompt.userChoice;
    hide();
  });
  if ("serviceWorker" in navigator) {
    addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
  }
}

/** Read the 6-step to-do list aloud (Nepali voice if the device has one, else Hindi/any). */
function initReadAloud() {
  const btn = $("readAloud");
  let speaking = false;
  const pickVoice = () => {
    const voices = speechSynthesis.getVoices();
    const prefer = getLang() === "en" ? ["en"] : ["ne", "hi"];
    for (const p of prefer) {
      const v = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(p));
      if (v) return v;
    }
    return voices[0] || null;
  };
  const finish = () => { speaking = false; restoreLabel(btn); };

  if (!("speechSynthesis" in window)) { btn.hidden = true; return; }
  speechSynthesis.getVoices(); // warm up: some browsers load voices lazily

  btn.addEventListener("click", () => {
    if (speaking) { speechSynthesis.cancel(); finish(); return; }
    const lines = [...document.querySelectorAll(".todo-list li a")].map((a, i) => `${i + 1}. ${a.textContent.trim()}`);
    const voice = pickVoice();
    speechSynthesis.cancel();
    lines.forEach((line, i) => {
      const u = new SpeechSynthesisUtterance(line);
      u.lang = voice ? voice.lang : getLang() === "en" ? "en-US" : "ne-NP";
      if (voice) u.voice = voice;
      u.rate = 0.92;
      if (i === lines.length - 1) u.onend = finish;
      speechSynthesis.speak(u);
    });
    speechSynthesis.resume();
    speaking = true;
    btn.textContent = t().stop;
  });
}

/** Printing needs the A4 sheet visible: <details> content is not printed while closed. */
function initPrint() {
  const details = document.querySelector(".sheet-details");
  addEventListener("beforeprint", () => { details.open = true; });
  $("printSheetBtn").addEventListener("click", () => print());
}

export function initExtras() {
  initInstall();
  initReadAloud();
  initPrint();
  $("copyLink").addEventListener("click", (e) => copyText(SITE_URL, e.currentTarget));
}
