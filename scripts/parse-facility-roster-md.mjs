/**
 * Parses `.docs/Facility_Roster_27th_2026-02.md` into structured JSON for the UI.
 *
 * Run: node scripts/parse-facility-roster-md.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const MD = path.join(ROOT, ".docs", "Facility_Roster_27th_2026-02.md");
const OUT = path.join(ROOT, "data", "facilities", "facility-roster-27.json");

function extract(regex, text, group = 1) {
  const m = text.match(regex);
  return m ? m[group].trim() : "";
}

/** Split markdown pipe row; trims segments; drops leading/trailing empties from pipes. */
function splitPipeRow(line) {
  const raw = line.trim();
  if (!raw.startsWith("|")) return [];
  const inner = raw.slice(1, raw.endsWith("|") ? -1 : undefined);
  return inner.split("|").map((s) => s.trim());
}

function isCompleteFacilityRow(buffer) {
  const t = buffer.trim();
  if (!t.startsWith("|")) return false;
  if (!t.endsWith("|")) return false;
  const parts = splitPipeRow(t);
  return parts.length >= 5 && /^\d+$/.test(parts[0]);
}

function parseTableRows(block) {
  const lines = block.split("\n");
  const rows = [];
  let i = 0;
  let mode = "seek";

  while (i < lines.length) {
    const line = lines[i];
    if (mode === "seek") {
      if (line.includes("| # |") && line.includes("Facility / Cơ sở")) {
        mode = "afterHeader";
      }
      i += 1;
      continue;
    }
    if (mode === "afterHeader") {
      if (/^\|\s*[-:]/.test(line.trim())) {
        mode = "body";
      }
      i += 1;
      continue;
    }
    if (mode === "body") {
      const t = line.trim();
      if (t === "" || t.startsWith("###")) break;
      if (/^\|\s*[-:]/.test(t)) {
        i += 1;
        continue;
      }
      if (!t.startsWith("|") || !/^\|\s*\d/.test(t)) {
        i += 1;
        continue;
      }
      let buf = t;
      let j = i;
      while (j < lines.length && !isCompleteFacilityRow(buf)) {
        j += 1;
        if (j >= lines.length) break;
        const next = lines[j].trim();
        if (next === "" || next.startsWith("###")) break;
        buf = `${buf.trimEnd()} ${next}`;
      }
      if (!isCompleteFacilityRow(buf)) {
        i += 1;
        continue;
      }
      const parts = splitPipeRow(buf);
      const idx = parts[0];
      const facilityName = parts[1];
      const facilityType = parts[2];
      const homeLeader = parts[3] === "" ? "—" : parts[3];
      const deputy = parts[4] === "" || parts[4] === undefined ? "—" : parts[4];
      rows.push({
        index: Number.parseInt(idx, 10),
        facilityName,
        facilityType,
        homeLeader,
        deputy,
      });
      i = j + 1;
      continue;
    }
    i += 1;
  }
  return rows;
}

function parseAreas(md) {
  const chunks = md.split(/\n(?=### )/);
  const areas = [];
  for (const chunk of chunks) {
    if (!chunk.startsWith("### ")) continue;
    const titleLine = chunk.match(/^### (.+)$/m);
    const sectionTitle = titleLine ? titleLine[1].trim() : "";

    const nameJa = extract(/\*\*Japanese name[^*]*:\*\*\s*(.+)/, chunk);
    const mg = extract(/\*\*MG \(Section Chief\)[^*]*:\*\*\s*(.+)/, chunk);
    const declared = extract(/\*\*Facility count \(declared\)[^*]*:\*\*\s*(\d+)/, chunk);
    const parsed = extract(/\*\*Facility count \(parsed\)[^*]*:\*\*\s*(\d+)/, chunk);

    if (!nameJa) continue;

    const facilities = parseTableRows(chunk);
    const declaredNum = declared ? Number.parseInt(declared, 10) : facilities.length;
    const parsedNum = parsed ? Number.parseInt(parsed, 10) : facilities.length;

    areas.push({
      sectionTitle,
      areaNameJa: nameJa,
      areaManager: mg || "—",
      facilityCountDeclared: declaredNum,
      facilityCountParsed: parsedNum,
      facilities,
    });
  }
  return areas;
}

function main() {
  const md = fs.readFileSync(MD, "utf8");
  const areas = parseAreas(md);
  const totalFacilities = areas.reduce((n, a) => n + a.facilities.length, 0);
  const payload = {
    source: "Facility_Roster_27th_2026-02.md",
    generatedNote: "Regenerate with: node scripts/parse-facility-roster-md.mjs",
    areaCount: areas.length,
    totalFacilities,
    areas,
  };
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  console.log(`Wrote ${areas.length} areas, ${totalFacilities} facilities → ${path.relative(ROOT, OUT)}`);
}

main();
