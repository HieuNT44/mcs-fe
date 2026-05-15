/**
 * Rebuild data/hl-surveys/files/hl-2025-02-zenkoku.csv from .docs/HL_Survey_Table_2025-02.md (UTF-8).
 * Run: node scripts/rebuild-hl-survey-seed-from-doc.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const mdPath = path.join(root, ".docs", "HL_Survey_Table_2025-02.md");
const outPath = path.join(root, "data", "hl-surveys", "files", "hl-2025-02-zenkoku.csv");

const HEADER = "Time,Area,Facility,Name,Q1,Q2,Q3,Q4,Q5,Q6,Q7,Q8,Q9,Q10,Q11,Q12";

function csvEscape(cell) {
  const s = String(cell);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function parseRow(line) {
  if (!/^\|\s*\d+\s*\|/.test(line)) {
    return null;
  }
  const parts = line.split("|").map((p) => p.trim());
  if (parts.length < 18) {
    return null;
  }
  return parts.slice(2, 18);
}

const md = fs.readFileSync(mdPath, "utf8");
const lines = md.split(/\n/);
const rows = [];
for (const line of lines) {
  const cells = parseRow(line);
  if (cells !== null && cells.length === 16) {
    rows.push(cells.map(csvEscape).join(","));
  }
}

const body = `${HEADER}\n${rows.join("\n")}\n`;
fs.writeFileSync(outPath, body, "utf8");
console.log(`Wrote ${outPath} (${String(rows.length)} data rows)`);
