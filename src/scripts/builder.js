/** Excel builder: buyer rows, totals, device storage, download and import. */
import { $, t, onLangChange } from "./i18n.js";
import { say, copyText } from "./ui.js";
import { makeXlsx, readBuyersFile } from "./xlsx.js";

const FEE_RATE = 0.005; // 0.5% Skill Promotion Fee
const STORE_KEY = "spf-excel-v1";
const rowsEl = $("buyerRows");
let ready = false; // don't save while the saved data is still being restored

const fmt = (n) => "Rs " + n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const isUsed = (r) => r.name || r.addr || r.value > 0;
const field = (tr, cls) => tr.querySelector(".f-" + cls);

/** Apply placeholders, labels and aria text to a row in the current language. */
function labelRow(tr) {
  const s = t();
  const fields = [["name", s.namePh, " *"], ["pan", s.panPh, ""], ["addr", s.addrPh, " *"], ["value", s.valuePh, " *"]];
  fields.forEach(([cls, text, star], i) => {
    field(tr, cls).placeholder = text;
    field(tr, cls).setAttribute("aria-label", text + star);
    tr.querySelectorAll("td[data-label]")[i].dataset.label = s.columns[i];
  });
  const remove = tr.querySelector(".remove");
  remove.title = s.remove;
  remove.setAttribute("aria-label", s.remove);
}

function addRow(data = {}) {
  const tr = document.createElement("tr");
  tr.innerHTML =
    '<td data-label=""><input class="f-name" type="text" autocomplete="off"></td>' +
    '<td data-label=""><input class="f-pan" type="text" inputmode="numeric" autocomplete="off"></td>' +
    '<td data-label=""><input class="f-addr" type="text" autocomplete="off"></td>' +
    '<td data-label=""><input class="f-value" type="number" min="0" step="0.01" inputmode="decimal"></td>' +
    '<td><button type="button" class="remove">✕</button></td>';
  field(tr, "name").value = data.name || "";
  field(tr, "pan").value = data.pan || "";
  field(tr, "addr").value = data.addr || "";
  field(tr, "value").value = data.value ?? "";
  tr.querySelector(".remove").addEventListener("click", () => {
    const next = tr.nextElementSibling || tr.previousElementSibling;
    tr.remove();
    update();
    (next ? field(next, "name") : $("addRow")).focus();
  });
  tr.querySelectorAll("input").forEach((i) => i.addEventListener("input", update));
  rowsEl.appendChild(tr);
  labelRow(tr);
  update();
  return tr;
}

const readRows = () => [...rowsEl.querySelectorAll("tr")].map((tr) => ({
  name: field(tr, "name").value.trim(),
  pan: field(tr, "pan").value.trim(),
  addr: field(tr, "addr").value.trim(),
  value: parseFloat(field(tr, "value").value) || 0,
}));

const total = () => readRows().reduce((sum, r) => sum + r.value, 0);

function save() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({ month: $("monthName").value, rows: readRows() }));
    $("saveState").textContent = t().saved;
  } catch {}
}

/** Recalculate the three totals; save to the device. */
function update() {
  const sum = total();
  $("rowCount").textContent = String(readRows().filter(isUsed).length);
  $("totalValue").textContent = fmt(sum);
  $("totalFee").textContent = fmt(sum * FEE_RATE);
  if (ready) save();
}

/** Replace all rows (used by example, clear and import). */
function setRows(list, blanks = 0) {
  rowsEl.innerHTML = "";
  list.forEach(addRow);
  for (let i = 0; i < blanks; i++) addRow();
}

function clearAll() {
  if (!confirm(t().clearConfirm)) return;
  setRows([], 3);
  $("monthName").value = "";
  try { localStorage.removeItem(STORE_KEY); } catch {} // after setRows: addRow() re-saves
  $("saveState").textContent = "";
  say(t().cleared);
  $("excel").scrollIntoView({ behavior: "smooth" });
}

function download() {
  const rows = readRows().filter(isUsed);
  if (rows.length === 0) return say(t().needRow);
  const bad = rows.findIndex((r) => !r.name || !r.addr || !(r.value > 0));
  if (bad !== -1) return say(t().badRow(bad + 1));
  const month = $("monthName").value.trim().replace(/[^\w\- ]/g, "").trim();
  const url = URL.createObjectURL(makeXlsx(rows));
  const a = document.createElement("a");
  a.href = url;
  a.download = month ? `SkillPromotion-${month}.xlsx` : "SkillPromotion.xlsx";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  say(t().downloaded);
}

async function importFile(event) {
  const file = event.target.files[0];
  event.target.value = ""; // allow picking the same file again
  if (!file) return;
  try {
    const buyers = await readBuyersFile(file);
    if (buyers.length === 0) return say(t().importEmpty);
    setRows(buyers);
    say(t().imported(buyers.length));
    $("excel").scrollIntoView({ behavior: "smooth" });
  } catch {
    say(t().importFail);
  }
}

export function initBuilder() {
  onLangChange(() => rowsEl.querySelectorAll("tr").forEach(labelRow));

  $("monthName").addEventListener("input", save);
  $("addRow").addEventListener("click", () => field(addRow(), "name").focus());
  $("clearRows").addEventListener("click", clearAll);
  $("downloadExcel").addEventListener("click", download);
  $("importFile").addEventListener("change", importFile);
  $("exampleRow").addEventListener("click", () => {
    setRows([
      { name: "उदाहरण क्रेता", pan: "", addr: "काठमाडौं", value: 100000 },
      { name: "Example Buyer", pan: "123456789", addr: "Lalitpur", value: 50000 },
    ], 1);
    say(t().example);
  });
  $("copyTotal").addEventListener("click", (e) => copyText(total().toFixed(2), e.currentTarget));
  $("copyFee").addEventListener("click", (e) => copyText((total() * FEE_RATE).toFixed(2), e.currentTarget));

  // Restore what the shopkeeper typed last time (stored only in this browser).
  let restored = false;
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
    if (saved && Array.isArray(saved.rows) && saved.rows.length) {
      $("monthName").value = saved.month || "";
      saved.rows.forEach(addRow);
      restored = true;
    }
  } catch {}
  if (!restored) setRows([], 3);
  ready = true;
  update();
}
