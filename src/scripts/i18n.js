/**
 * Language handling (Nepali default, English optional).
 *
 * Any element with a `data-en` attribute holds its English HTML there; the
 * original (Nepali) HTML is captured once at load into `data-ne`.
 * Script-generated messages live in STR below.
 */
export const $ = (id) => document.getElementById(id);

export const STR = {
  ne: {
    namePh: "क्रेताको नाम", panPh: "PAN (भएमा)", addrPh: "ठेगाना", valuePh: "रकम",
    columns: ["क्रेताको नाम", "स्थायी लेखा नं (भएमा)", "ठेगाना", "शुल्क लाग्ने मूल्य (रु.)"],
    remove: "यो लाइन हटाउनुहोस्",
    needRow: "कम्तीमा एक जना क्रेताको नाम, ठेगाना र रकम भर्नुहोस्।",
    badRow: (n) => `लाइन ${n} अधुरो छ — नाम, ठेगाना र ० भन्दा बढी रकम चाहिन्छ।`,
    downloaded: "Excel फाइल डाउनलोड भयो। अब चरण २ बाट अगाडि बढ्नुहोस्।",
    cleared: "सबै लाइन मेटियो।",
    clearConfirm: "सबै क्रेता विवरण मेट्ने हो?",
    example: "उदाहरण भरियो — आफ्ना वास्तविक क्रेता हाल्नुहोस्, वा सबै मेट्नुहोस्।",
    imported: (n) => `Excel बाट ${n} जना क्रेता load भयो। जाँचेर download गर्नुहोस्।`,
    saved: "✓ यही फोनमा सुरक्षित भयो",
    copied: "✓ कपी भयो",
    importFail: "फाइल पढ्न सकिएन। IRD नमुना ढाँचाको .xlsx वा .csv छान्नुहोस्।",
    importEmpty: "फाइलमा क्रेताको विवरण भेटिएन। शीर्षक लाइन (क्रेताको नाम, ठेगाना, शुल्क लाग्ने मूल्य) छ कि जाँच्नुहोस्।",
    stop: "⏹ रोक्नुहोस्",
  },
  en: {
    namePh: "Buyer name", panPh: "PAN (if any)", addrPh: "Address", valuePh: "Amount",
    columns: ["Buyer name", "PAN (if any)", "Address", "Taxable value (Rs)"],
    remove: "Remove this row",
    needRow: "Enter at least one buyer's name, address and amount.",
    badRow: (n) => `Row ${n} is incomplete — name, address and an amount above 0 are required.`,
    downloaded: "Excel file downloaded. Continue from Step 2.",
    cleared: "All rows cleared.",
    clearConfirm: "Delete all buyer rows?",
    example: "Example filled — replace with your real buyers, or Clear all.",
    imported: (n) => `Loaded ${n} buyers from Excel. Check them, then download.`,
    saved: "✓ Saved on this phone",
    copied: "✓ Copied",
    importFail: "Could not read that file. Choose an .xlsx or .csv in the IRD sample format.",
    importEmpty: "No buyer rows found. Check the file has the header row (buyer name, address, taxable value).",
    stop: "⏹ Stop",
  },
};

let lang = "ne";
const listeners = [];

export const getLang = () => lang;
export const t = () => STR[lang];
/** Run `fn` whenever the language changes (used to re-label table rows). */
export const onLangChange = (fn) => listeners.push(fn);

/** Put an element's label back to the current language (after a temporary "Copied" text). */
export const restoreLabel = (el) => { el.innerHTML = lang === "en" ? el.dataset.en : el.dataset.ne; };

export function setLang(next) {
  lang = next;
  document.documentElement.lang = next;
  document.querySelectorAll("[data-en]").forEach((el) => restoreLabel(el));
  document.querySelectorAll("img[data-en-alt]").forEach((img) => {
    img.dataset.neAlt ??= img.alt;
    img.alt = next === "en" ? img.dataset.enAlt : img.dataset.neAlt;
  });
  for (const code of ["ne", "en"]) {
    const btn = $("lang" + code[0].toUpperCase() + code[1]);
    btn.classList.toggle("active", next === code);
    btn.setAttribute("aria-pressed", String(next === code));
  }
  listeners.forEach((fn) => fn());
  try { localStorage.setItem("spf-lang", next); } catch {}
}

export function initLang() {
  // Remember the original Nepali markup before anything swaps it.
  document.querySelectorAll("[data-en]").forEach((el) => { el.dataset.ne = el.innerHTML; });
  $("langNe").addEventListener("click", () => setLang("ne"));
  $("langEn").addEventListener("click", () => setLang("en"));
  let saved = null;
  try { saved = localStorage.getItem("spf-lang"); } catch {}
  setLang(saved === "en" ? "en" : "ne");
}
