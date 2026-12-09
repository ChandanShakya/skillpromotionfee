/**
 * Minimal .xlsx reader/writer — no library, works offline.
 * An .xlsx is a ZIP of XML files; we write an uncompressed ZIP and read
 * both stored and deflated entries (via the browser's DecompressionStream).
 */

const HEADERS = ["क्रेताको नाम", "स्थायी लेखा नं (उपलब्ध भएकोमा)", "ठेगाना", "शुल्क लाग्ने मूल्य"];
const XML_HEAD = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n`;

const escapeXml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const decodeXml = (t) => t.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");

/* ---------- CRC-32 (required by the ZIP format) ---------- */
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(bytes) {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/* ---------- Writing ---------- */

/** Build the worksheet XML: header row + one row per buyer. */
function sheetXml(rows) {
  const cell = (ref, val, isNum) =>
    isNum ? `<c r="${ref}"><v>${val}</v></c>`
    : val === "" ? `<c r="${ref}"/>`
    : `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(val)}</t></is></c>`;

  let body = `<row r="1">${HEADERS.map((h, i) => cell("ABCD"[i] + "1", h)).join("")}</row>`;
  rows.forEach((r, i) => {
    const n = i + 2;
    body += `<row r="${n}">${cell("A" + n, r.name)}${cell("B" + n, r.pan)}${cell("C" + n, r.addr)}${cell("D" + n, r.value, true)}</row>`;
  });
  return `${XML_HEAD}<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><dimension ref="A1:D${rows.length + 1}"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols><col min="1" max="3" width="31" customWidth="1"/><col min="4" max="4" width="20" customWidth="1"/></cols><sheetData>${body}</sheetData></worksheet>`;
}

/** Pack [name, text] pairs into an uncompressed ZIP Blob. */
function zipStore(files) {
  const enc = new TextEncoder();
  const chunks = [];
  const central = [];
  let offset = 0;
  for (const [name, text] of files) {
    const nameBytes = enc.encode(name);
    const data = enc.encode(text);
    const crc = crc32(data);

    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true); // UTF-8 file names
    local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, data.length, true);
    local.setUint16(26, nameBytes.length, true);
    chunks.push(new Uint8Array(local.buffer), nameBytes, data);

    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true);
    cen.setUint16(4, 20, true);
    cen.setUint16(6, 20, true);
    cen.setUint16(8, 0x0800, true);
    cen.setUint32(16, crc, true);
    cen.setUint32(20, data.length, true);
    cen.setUint32(24, data.length, true);
    cen.setUint16(28, nameBytes.length, true);
    cen.setUint32(42, offset, true);
    central.push(new Uint8Array(cen.buffer), nameBytes);
    offset += 30 + nameBytes.length + data.length;
  }
  const centralSize = central.reduce((s, c) => s + c.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, offset, true);
  return new Blob([...chunks, ...central, new Uint8Array(end.buffer)], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}

const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PKG_REL = "http://schemas.openxmlformats.org/package/2006/relationships";
const MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const OOXML = "application/vnd.openxmlformats-officedocument.spreadsheetml";

/** Rows: [{ name, pan, addr, value }] → .xlsx Blob in the IRD sample layout. */
export function makeXlsx(rows) {
  return zipStore([
    ["[Content_Types].xml", `${XML_HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${OOXML}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${OOXML}.worksheet+xml"/></Types>`],
    ["_rels/.rels", `${XML_HEAD}<Relationships xmlns="${PKG_REL}"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml", `${XML_HEAD}<workbook xmlns="${MAIN}" xmlns:r="${REL}"><sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", `${XML_HEAD}<Relationships xmlns="${PKG_REL}"><Relationship Id="rId1" Type="${REL}/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`],
    ["xl/worksheets/sheet1.xml", sheetXml(rows)],
  ]);
}

/* ---------- Reading ---------- */

const xmlTexts = (xml) => [...xml.matchAll(/<t[^>]*>([^<]*)<\/t>/g)].map((m) => decodeXml(m[1])).join("");

/** Read a ZIP's entries into { fileName: text }. Supports stored (0) and deflate (8). */
async function unzipEntries(buffer) {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  let eocd = -1; // end-of-central-directory record, searched from the end
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65558); i--) {
    if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd === -1) throw new Error("not a zip");
  const count = view.getUint16(eocd + 10, true);
  let off = view.getUint32(eocd + 16, true);
  const entries = {};
  const dec = new TextDecoder();
  for (let n = 0; n < count; n++) {
    const method = view.getUint16(off + 10, true);
    const compSize = view.getUint32(off + 20, true);
    const nameLen = view.getUint16(off + 28, true);
    const extraLen = view.getUint16(off + 30, true);
    const commentLen = view.getUint16(off + 32, true);
    const localOff = view.getUint32(off + 42, true);
    const name = dec.decode(bytes.slice(off + 46, off + 46 + nameLen));
    const dataStart = localOff + 30 + view.getUint16(localOff + 26, true) + view.getUint16(localOff + 28, true);
    const comp = bytes.slice(dataStart, dataStart + compSize);
    if (method === 0) entries[name] = dec.decode(comp);
    else if (method === 8) {
      const stream = new Blob([comp]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      entries[name] = await new Response(stream).text();
    }
    off += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

/** First worksheet → 2D array of cell text. */
function sheetToGrid(entries) {
  const shared = entries["xl/sharedStrings.xml"]
    ? [...entries["xl/sharedStrings.xml"].matchAll(/<si>(.*?)<\/si>/gs)].map((m) => xmlTexts(m[1]))
    : [];
  const sheetName = Object.keys(entries).find((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k));
  if (!sheetName) throw new Error("no sheet");
  const grid = [];
  for (const rowMatch of entries[sheetName].matchAll(/<row[^>]*>(.*?)<\/row>/gs)) {
    const row = [];
    for (const cellMatch of rowMatch[1].matchAll(/<c\s+([^>]*?)(?:\/>|>(.*?)<\/c>)/gs)) {
      const attrs = cellMatch[1];
      const inner = cellMatch[2] || "";
      const letters = (attrs.match(/r="([A-Z]+)\d+"/) || [])[1] || "";
      let col = -1; // "A" → 0, "B" → 1, "AA" → 26 …
      for (const ch of letters) col = (col + 1) * 26 + (ch.charCodeAt(0) - 65);
      const type = (attrs.match(/t="([^"]+)"/) || [])[1] || "";
      let value = "";
      if (type === "inlineStr") value = xmlTexts(inner);
      else {
        const v = (inner.match(/<v>([^<]*)<\/v>/) || [])[1];
        if (v !== undefined) value = type === "s" ? (shared[parseInt(v, 10)] ?? "") : decodeXml(v);
      }
      if (col >= 0) row[col] = value;
    }
    grid.push(row);
  }
  return grid;
}

/** CSV text → 2D array (handles quoted cells and "" escapes). */
function csvToGrid(text) {
  return text.replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.trim()).map((line) => {
    const cells = [];
    let cur = "", inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (inQuotes) {
        if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
        else if (ch === '"') inQuotes = false;
        else cur += ch;
      } else if (ch === '"') inQuotes = true;
      else if (ch === ",") { cells.push(cur); cur = ""; }
      else cur += ch;
    }
    cells.push(cur);
    return cells;
  });
}

/** Grid → buyers. Finds the header row and columns by name, falling back to A–D. */
function gridToBuyers(grid) {
  const norm = (t) => String(t || "").replace(/\s+/g, "").toLowerCase();
  let headerIdx = grid.findIndex((r) => r.some((c) => norm(c).includes("क्रेताको") || norm(c) === "name" || norm(c).includes("buyer")));
  if (headerIdx === -1) headerIdx = 0;
  const head = (grid[headerIdx] || []).map(norm);
  const col = (fallback, ...keys) => {
    const i = head.findIndex((h) => keys.some((k) => h.includes(k)));
    return i === -1 ? fallback : i;
  };
  const cName = col(0, "क्रेताको", "buyer", "name");
  const cPan = col(1, "स्थायी", "pan");
  const cAddr = col(2, "ठेगाना", "address");
  const cVal = col(3, "शुल्कलाग्ने", "taxable", "value", "amount", "मूल्य");
  return grid.slice(headerIdx + 1)
    .map((r) => ({
      name: String(r[cName] || "").trim(),
      pan: String(r[cPan] || "").trim(),
      addr: String(r[cAddr] || "").trim(),
      value: parseFloat(String(r[cVal] || "").replace(/,/g, "")) || 0,
    }))
    .filter((r) => r.name || r.addr || r.value > 0);
}

/** File (.xlsx or .csv) → buyers. Throws if the file cannot be read. */
export async function readBuyersFile(file) {
  const grid = /\.csv$/i.test(file.name)
    ? csvToGrid(await file.text())
    : sheetToGrid(await unzipEntries(await file.arrayBuffer()));
  return gridToBuyers(grid);
}
