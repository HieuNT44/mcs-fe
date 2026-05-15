/**
 * Generates CSV "sheets" for division / area / homucho test accounts from
 * .docs/Facility_List_Master_27th_2026-02.md + static division→area map
 * aligned with .docs/Division_Leadership_Managers_27th_2026-02.md Part B.
 *
 * Run: node scripts/generate-account-sheets.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const OUT = path.join(ROOT, "seed", "account-sheets");
const MASTER = path.join(ROOT, ".docs", "Facility_List_Master_27th_2026-02.md");

/** Parent division (slug) → area slugs under Part B directory */
const DIVISION_TO_AREAS = {
  "division-hokkaido-tohoku": [
    "area-hokkaido-1",
    "area-hokkaido-2",
    "area-hokuriku-block",
    "area-miyagi-akita",
    "area-fukushima-1-yamagata",
    "area-fukushima-2",
  ],
  "division-hokuriku-koshinetsu": ["area-nagano", "area-yamanashi", "area-niigata"],
  "division-saitama-1": ["area-saitama-1", "area-saitama-2", "area-saitama-3"],
  "division-saitama-2": [
    "area-saitama-4",
    "area-saitama-5",
    "area-saitama-6",
    "area-saitama-7",
  ],
  "division-chiba-ibaraki": [
    "area-chiba-1",
    "area-chiba-2",
    "area-chiba-3",
    "area-chiba-4",
    "area-ibaraki",
  ],
  "division-tokyo-kanagawa": [
    "area-tokyo-kanagawa-1",
    "area-tokyo-kanagawa-2",
    "area-tokyo-kanagawa-3",
    "area-tokyo-kanagawa-4",
    "area-tokyo-kanagawa-5",
    "area-tokyo-kanagawa-6",
    "area-tokyo-kanagawa-7",
  ],
  "division-shizuoka": ["area-shizuoka-1", "area-shizuoka-2"],
  "division-tokai": ["area-aichi-1", "area-aichi-2", "area-aichi-3"],
  "division-gifu": ["area-gifu-1", "area-gifu-2", "area-gifu-3", "area-gifu-4"],
  "division-west-japan": [
    "area-west-japan-1",
    "area-west-japan-2",
    "area-mie",
    "area-west-japan-3",
    "area-hyogo",
  ],
  "division-shikoku-central-kyushu": [
    "area-shikoku",
    "area-hiroshima-1",
    "area-hiroshima-2",
    "area-kyushu",
  ],
  "division-urban-low-cost": ["area-urban-low-cost-nakajima", "area-urban-low-cost-umemoto"],
  "division-tokutei": ["area-tokutei-ops-1", "area-tokutei-ops-2"],
  "division-medical-nursing": ["area-medical-nursing"],
};

/** Master "Area" cell → area slug (must match DIVISION_TO_AREAS values) */
const MASTER_AREA_LABEL_TO_SLUG = {
  "Hyogo (兵庫)": "area-hyogo",
  "Miyagi/Akita (宮城・秋田)": "area-miyagi-akita",
  "Hokuriku (北陸)": "area-hokuriku-block",
  "Mie (三重)": "area-mie",
  "Tokyo/Kanagawa #6 (東京・神奈川第6)": "area-tokyo-kanagawa-6",
  "Saitama #2 (埼玉第2)": "area-saitama-2",
  "Urban Low-Cost Div. (都市型軽費 事業部)": "area-urban-low-cost-shared",
  "Saitama #1 (埼玉第1)": "area-saitama-1",
  "Yamanashi (山梨)": "area-yamanashi",
  "Chiba #4 (千葉第4)": "area-chiba-4",
  "Shizuoka #2 (静岡第2)": "area-shizuoka-2",
  "Tokyo/Kanagawa #1 (東京・神奈川第1)": "area-tokyo-kanagawa-1",
  "Tokyo/Kanagawa #4 (東京・神奈川第4)": "area-tokyo-kanagawa-4",
  "Saitama #3 (埼玉第3)": "area-saitama-3",
  "Saitama #6 (埼玉第6)": "area-saitama-6",
  "Saitama #5 (埼玉第5)": "area-saitama-5",
  "Saitama #7 (埼玉第7)": "area-saitama-7",
  "Kyushu (九州)": "area-kyushu",
  "Gifu #4 (岐阜第4)": "area-gifu-4",
  "Fukushima #1/Yamagata (福島第1・山形)": "area-fukushima-1-yamagata",
  "Tokyo/Kanagawa #3 (東京・神奈川第3)": "area-tokyo-kanagawa-3",
  "Tokyo/Kanagawa #2 (東京・神奈川第2)": "area-tokyo-kanagawa-2",
  "Tokyo/Kanagawa #7 (東京・神奈川第7)": "area-tokyo-kanagawa-7",
  "Hokkaido #2 (北海道第2)": "area-hokkaido-2",
  "Shizuoka #1 (静岡第1)": "area-shizuoka-1",
  "West Japan #1 (西日本第1)": "area-west-japan-1",
  "Gifu #3 (岐阜第3)": "area-gifu-3",
  "Aichi #1 (愛知第1)": "area-aichi-1",
  "Chiba #1 (千葉第1)": "area-chiba-1",
  "Gifu #2 (岐阜第2)": "area-gifu-2",
  "Saitama #4 (埼玉第4)": "area-saitama-4",
  "Aichi #3 (愛知第3)": "area-aichi-3",
  "Tokyo/Kanagawa #5 (東京・神奈川第5)": "area-tokyo-kanagawa-5",
  "Nagano (長野)": "area-nagano",
  "West Japan #3 (西日本第3)": "area-west-japan-3",
  "Hokkaido #1 (北海道第1)": "area-hokkaido-1",
  "Shikoku (四国)": "area-shikoku",
  "Gifu #1 (岐阜第1)": "area-gifu-1",
  "Chiba #3 (千葉第3)": "area-chiba-3",
  "Chiba #2 (千葉第2)": "area-chiba-2",
  "Hiroshima #2 (広島第2)": "area-hiroshima-2",
  "Ibaraki (茨城)": "area-ibaraki",
  "Hiroshima #1 (広島第1)": "area-hiroshima-1",
  "Niigata (新潟)": "area-niigata",
  "Fukushima #2 (福島第2)": "area-fukushima-2",
  "West Japan #2 (西日本第2)": "area-west-japan-2",
  "Aichi #2 (愛知第2)": "area-aichi-2",
  "Tokutei Ops Sec.1 (特定施設運営一課)": "area-tokutei-ops-1",
  "Tokutei Ops Sec.2 (特定施設運営二課)": "area-tokutei-ops-2",
  "Medical Nursing Div. (医療看護 事業部)": "area-medical-nursing",
};

const DIVISION_META = [
  {
    slug: "division-hokkaido-tohoku",
    nameJp: "北海道・東北事業部",
    nameEn: "Hokkaido & Tohoku Division",
  },
  {
    slug: "division-hokuriku-koshinetsu",
    nameJp: "北陸・甲信越事業部",
    nameEn: "Hokuriku & Koshinetsu Division",
  },
  { slug: "division-saitama-1", nameJp: "埼玉第1事業部", nameEn: "Saitama Division 1" },
  { slug: "division-saitama-2", nameJp: "埼玉第2事業部", nameEn: "Saitama Division 2" },
  {
    slug: "division-chiba-ibaraki",
    nameJp: "千葉・茨城事業部",
    nameEn: "Chiba & Ibaraki Division",
  },
  {
    slug: "division-tokyo-kanagawa",
    nameJp: "東京・神奈川事業部",
    nameEn: "Tokyo & Kanagawa Division",
  },
  { slug: "division-shizuoka", nameJp: "静岡事業部", nameEn: "Shizuoka Division" },
  { slug: "division-tokai", nameJp: "東海事業部", nameEn: "Tokai Division" },
  { slug: "division-gifu", nameJp: "岐阜事業部", nameEn: "Gifu Division" },
  { slug: "division-west-japan", nameJp: "西日本事業部", nameEn: "West Japan Division" },
  {
    slug: "division-shikoku-central-kyushu",
    nameJp: "四国・中九州事業部",
    nameEn: "Shikoku & Central Kyushu Division",
  },
  {
    slug: "division-urban-low-cost",
    nameJp: "都市型軽費事業部",
    nameEn: "Urban Low-Cost Division",
  },
  {
    slug: "division-tokutei",
    nameJp: "特定施設事業部",
    nameEn: "Tokutei Facilities Division",
  },
  {
    slug: "division-medical-nursing",
    nameJp: "医療看護事業部",
    nameEn: "Medical & Nursing Division",
  },
];

const AREA_META = [
  { slug: "area-hokkaido-1", nameJp: "北海道第1", nameEn: "Hokkaido #1" },
  { slug: "area-hokkaido-2", nameJp: "北海道第2", nameEn: "Hokkaido #2" },
  { slug: "area-hokuriku-block", nameJp: "北陸", nameEn: "Hokuriku (under Hokkaido&Tohoku in doc)" },
  { slug: "area-miyagi-akita", nameJp: "宮城・秋田", nameEn: "Miyagi/Akita" },
  { slug: "area-fukushima-1-yamagata", nameJp: "福島第1・山形", nameEn: "Fukushima #1/Yamagata" },
  { slug: "area-fukushima-2", nameJp: "福島第2", nameEn: "Fukushima #2" },
  { slug: "area-nagano", nameJp: "長野", nameEn: "Nagano" },
  { slug: "area-yamanashi", nameJp: "山梨", nameEn: "Yamanashi" },
  { slug: "area-niigata", nameJp: "新潟", nameEn: "Niigata" },
  { slug: "area-saitama-1", nameJp: "埼玉第1", nameEn: "Saitama #1" },
  { slug: "area-saitama-2", nameJp: "埼玉第2", nameEn: "Saitama #2" },
  { slug: "area-saitama-3", nameJp: "埼玉第3", nameEn: "Saitama #3" },
  { slug: "area-saitama-4", nameJp: "埼玉第4", nameEn: "Saitama #4" },
  { slug: "area-saitama-5", nameJp: "埼玉第5", nameEn: "Saitama #5" },
  { slug: "area-saitama-6", nameJp: "埼玉第6", nameEn: "Saitama #6" },
  { slug: "area-saitama-7", nameJp: "埼玉第7", nameEn: "Saitama #7" },
  { slug: "area-chiba-1", nameJp: "千葉第1", nameEn: "Chiba #1" },
  { slug: "area-chiba-2", nameJp: "千葉第2", nameEn: "Chiba #2" },
  { slug: "area-chiba-3", nameJp: "千葉第3", nameEn: "Chiba #3" },
  { slug: "area-chiba-4", nameJp: "千葉第4", nameEn: "Chiba #4" },
  { slug: "area-ibaraki", nameJp: "茨城", nameEn: "Ibaraki" },
  { slug: "area-tokyo-kanagawa-1", nameJp: "東京・神奈川第1", nameEn: "Tokyo/Kanagawa #1" },
  { slug: "area-tokyo-kanagawa-2", nameJp: "東京・神奈川第2", nameEn: "Tokyo/Kanagawa #2" },
  { slug: "area-tokyo-kanagawa-3", nameJp: "東京・神奈川第3", nameEn: "Tokyo/Kanagawa #3" },
  { slug: "area-tokyo-kanagawa-4", nameJp: "東京・神奈川第4", nameEn: "Tokyo/Kanagawa #4" },
  { slug: "area-tokyo-kanagawa-5", nameJp: "東京・神奈川第5", nameEn: "Tokyo/Kanagawa #5" },
  { slug: "area-tokyo-kanagawa-6", nameJp: "東京・神奈川第6", nameEn: "Tokyo/Kanagawa #6" },
  { slug: "area-tokyo-kanagawa-7", nameJp: "東京・神奈川第7", nameEn: "Tokyo/Kanagawa #7" },
  { slug: "area-shizuoka-1", nameJp: "静岡第1", nameEn: "Shizuoka #1" },
  { slug: "area-shizuoka-2", nameJp: "静岡第2", nameEn: "Shizuoka #2" },
  { slug: "area-aichi-1", nameJp: "愛知第1", nameEn: "Aichi #1" },
  { slug: "area-aichi-2", nameJp: "愛知第2", nameEn: "Aichi #2" },
  { slug: "area-aichi-3", nameJp: "愛知第3", nameEn: "Aichi #3" },
  { slug: "area-gifu-1", nameJp: "岐阜第1", nameEn: "Gifu #1" },
  { slug: "area-gifu-2", nameJp: "岐阜第2", nameEn: "Gifu #2" },
  { slug: "area-gifu-3", nameJp: "岐阜第3", nameEn: "Gifu #3" },
  { slug: "area-gifu-4", nameJp: "岐阜第4", nameEn: "Gifu #4" },
  { slug: "area-west-japan-1", nameJp: "西日本第1", nameEn: "West Japan #1" },
  { slug: "area-west-japan-2", nameJp: "西日本第2", nameEn: "West Japan #2" },
  { slug: "area-mie", nameJp: "三重", nameEn: "Mie" },
  { slug: "area-west-japan-3", nameJp: "西日本第3", nameEn: "West Japan #3" },
  { slug: "area-hyogo", nameJp: "兵庫", nameEn: "Hyogo" },
  { slug: "area-shikoku", nameJp: "四国", nameEn: "Shikoku" },
  { slug: "area-hiroshima-1", nameJp: "広島第1", nameEn: "Hiroshima #1" },
  { slug: "area-hiroshima-2", nameJp: "広島第2", nameEn: "Hiroshima #2" },
  { slug: "area-kyushu", nameJp: "九州", nameEn: "Kyushu" },
  {
    slug: "area-urban-low-cost-nakajima",
    nameJp: "都市型軽費（中島）",
    nameEn: "Urban Low-Cost — Nakajima row in directory",
  },
  {
    slug: "area-urban-low-cost-umemoto",
    nameJp: "都市型軽費（梅本）",
    nameEn: "Urban Low-Cost — Umemoto row in directory",
  },
  {
    slug: "area-urban-low-cost-shared",
    nameJp: "都市型軽費（施設マスター）",
    nameEn: "All TK facilities share this master Area label",
  },
  { slug: "area-tokutei-ops-1", nameJp: "特定施設運営一課", nameEn: "Tokutei Ops Sec.1" },
  { slug: "area-tokutei-ops-2", nameJp: "特定施設運営二課", nameEn: "Tokutei Ops Sec.2" },
  { slug: "area-medical-nursing", nameJp: "医療看護", nameEn: "Medical & Nursing (synthetic area for master)" },
];

function csvEscape(value) {
  const s = String(value ?? "");
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

/** Facility code pattern per master tables (excludes category summary rows). */
const FACILITY_CODE_RE = /^[A-Za-z]{2,5}\d{2,4}$/;

function parseFacilities(md) {
  const rows = [];
  for (const line of md.split("\n")) {
    if (!/^\| [0-9]+ \|/.test(line)) continue;
    const cells = line.split("|").map((c) => c.trim());
    if (cells.length < 11 || cells[2] === "Code") continue;
    const code = cells[2];
    if (!FACILITY_CODE_RE.test(code)) continue;
    rows.push({
      num: cells[1],
      code,
      nameKana: cells[3],
      areaLabel: cells[9],
      mg: cells[10],
    });
  }
  return rows;
}

function facilityIdFromRow(r) {
  const c = r.code.replace(/\s/g, "").toLowerCase();
  return `facility-${c}`;
}

function main() {
  const md = fs.readFileSync(MASTER, "utf8");
  const facilities = parseFacilities(md);

  const byAreaSlug = new Map();
  const unmapped = new Set();
  for (const f of facilities) {
    const slug = MASTER_AREA_LABEL_TO_SLUG[f.areaLabel];
    if (!slug) {
      unmapped.add(f.areaLabel);
      continue;
    }
    if (!byAreaSlug.has(slug)) byAreaSlug.set(slug, []);
    byAreaSlug.get(slug).push(f);
  }
  if (unmapped.size) {
    console.error("Unmapped Area labels:", [...unmapped]);
    process.exit(1);
  }

  /** Urban TK: duplicate master label → assign to both manager area rows */
  const urbanShared = byAreaSlug.get("area-urban-low-cost-shared") ?? [];
  byAreaSlug.delete("area-urban-low-cost-shared");
  byAreaSlug.set("area-urban-low-cost-nakajima", [...urbanShared]);
  byAreaSlug.set("area-urban-low-cost-umemoto", [...urbanShared]);

  fs.mkdirSync(OUT, { recursive: true });

  const allAreaSlugs = [...new Set(Object.values(DIVISION_TO_AREAS).flat())];
  const allFacilityIds = facilities.map(facilityIdFromRow);

  const divisionRows = [
    {
      hierarchy_tier: "Level 3 (Division / Management)",
      account_type: "Head office (company-wide)",
      email: "division@example.com",
      division_id: "(all)",
      division_name_jp: "全社",
      division_name_en: "Company-wide",
      managed_area_ids_json: JSON.stringify(allAreaSlugs),
      managed_facility_ids_json: JSON.stringify(allFacilityIds),
      access_level_app: 0,
      notes:
        "Profile: full area + facility ID lists (or use an all_access flag later). Part B doc: 14 parent divisions; internal '33 lines' taxonomy can be tracked separately.",
    },
  ];
  for (const d of DIVISION_META) {
    const areas = DIVISION_TO_AREAS[d.slug] ?? [];
    const facIds = new Set();
    for (const a of areas) {
      for (const f of byAreaSlug.get(a) ?? []) {
        facIds.add(facilityIdFromRow(f));
      }
    }
    divisionRows.push({
      hierarchy_tier: "Level 3 (Division / Management)",
      account_type: "Division GM (per division)",
      email: `${d.slug}@example.com`,
      division_id: d.slug,
      division_name_jp: d.nameJp,
      division_name_en: d.nameEn,
      managed_area_ids_json: JSON.stringify(areas),
      managed_facility_ids_json: JSON.stringify([...facIds]),
      access_level_app: 1,
      notes:
        "Same visibility pattern within division scope; profile stores managed area_ids for the division.",
    });
  }

  const divisionHeader = [
    "hierarchy_tier",
    "account_type",
    "email",
    "division_id",
    "division_name_jp",
    "division_name_en",
    "managed_area_ids_json",
    "managed_facility_ids_json",
    "access_level_app",
    "notes",
  ];
  fs.writeFileSync(
    path.join(OUT, "01-division-accounts.csv"),
    divisionHeader.join(",") +
      "\n" +
      divisionRows.map((r) => divisionHeader.map((h) => csvEscape(r[h])).join(",")).join("\n") +
      "\n",
    "utf8",
  );

  const areaSlugToDivision = new Map();
  for (const [div, areas] of Object.entries(DIVISION_TO_AREAS)) {
    for (const a of areas) areaSlugToDivision.set(a, div);
  }

  const areaRows = [];
  for (const a of AREA_META) {
    const div = areaSlugToDivision.get(a.slug);
    if (!div) continue;
    const list = byAreaSlug.get(a.slug) ?? [];
    const facilityIds = list.map(facilityIdFromRow);
    areaRows.push({
      hierarchy_tier: "Level 2 (Area Manager)",
      email: `${a.slug}@example.com`,
      area_id: a.slug,
      area_name_jp: a.nameJp,
      area_name_en: a.nameEn,
      parent_division_id: div,
      managed_facility_ids_json: JSON.stringify(facilityIds),
      facility_count: facilityIds.length,
      access_level_app: 2,
      notes:
        "Profile stores facility_ids (count varies by area). Email is area-{slug}@example.com (slug matches area_id).",
    });
  }

  const areaHeader = [
    "hierarchy_tier",
    "email",
    "area_id",
    "area_name_jp",
    "area_name_en",
    "parent_division_id",
    "managed_facility_ids_json",
    "facility_count",
    "access_level_app",
    "notes",
  ];
  fs.writeFileSync(
    path.join(OUT, "02-area-accounts.csv"),
    areaHeader.join(",") +
      "\n" +
      areaRows.map((r) => areaHeader.map((h) => csvEscape(r[h])).join(",")).join("\n") +
      "\n",
    "utf8",
  );

  const homuRows = [];
  for (const f of facilities) {
    const slug = MASTER_AREA_LABEL_TO_SLUG[f.areaLabel];
    const areaSlug =
      slug === "area-urban-low-cost-shared"
        ? "area-urban-low-cost-nakajima"
        : slug;
    const fid = facilityIdFromRow(f);
    const emailLocal = `homucho-${f.code.replace(/\s/g, "").toLowerCase()}`;
    homuRows.push({
      hierarchy_tier: "Level 1 (Homucho / facility lead)",
      email: `${emailLocal}@example.com`,
      facility_id: fid,
      facility_code: f.code,
      facility_name_kana: f.nameKana,
      parent_area_id: areaSlug,
      parent_division_id: areaSlugToDivision.get(areaSlug) ?? "",
      access_level_app: 3,
      notes:
        "One account per facility. Email uses facility code (GH001, TK001, …) for uniqueness; switch to homucho-{romanized-name} if required by policy.",
    });
  }

  const homuHeader = [
    "hierarchy_tier",
    "email",
    "facility_id",
    "facility_code",
    "facility_name_kana",
    "parent_area_id",
    "parent_division_id",
    "access_level_app",
    "notes",
  ];
  fs.writeFileSync(
    path.join(OUT, "03-homucho-accounts.csv"),
    homuHeader.join(",") +
      "\n" +
      homuRows.map((r) => homuHeader.map((h) => csvEscape(r[h])).join(",")).join("\n") +
      "\n",
    "utf8",
  );

  fs.writeFileSync(
    path.join(OUT, "README.md"),
    `# Account sheets (CSV)\n\nGenerated from \`.docs/Facility_List_Master_27th_2026-02.md\` + division/area map aligned with \`Division_Leadership_Managers_27th_2026-02.md\` Part B.\n\n## Files\n\n- **01-division-accounts.csv** — \`division@example.com\` + \`division-{slug}@example.com\` per parent division.\n- **02-area-accounts.csv** — \`area-{slug}@example.com\` with \`managed_facility_ids_json\`.\n- **03-homucho-accounts.csv** — \`homucho-{code}@example.com\` (code = GH001 / TK001 / ST001 / ENS001 … lowercased). \`facility_id\` = \`facility-{code}\` (unique per master row).\n\n## Regenerate\n\n\`\`\`bash\nnode scripts/generate-account-sheets.mjs\n\`\`\`\n\n## Hierarchy vs app \`accessLevel\`\n\n| Sheet level | Meaning | \`access_level_app\` (current code) |\n|-------------|---------|-------------------------------------|\n| Level 3 Division / Management | Division scope or company-wide | 0 = \`division@\`, 1 = per-division |\n| Level 2 Area Manager | Facilities in area | 2 |\n| Level 1 Homucho | Single facility | 3 |\n\n## Note on “33 divisions”\n\nMaster directory uses **14 parent divisions** (事業部) in Part B. If “33” refers to an internal business line taxonomy, add a column or join table later — not replaced in this export.\n\n## Urban Low-Cost (TK)\n\nMaster lists all TK facilities under one Area label. Two directory rows (中島 / 梅本) share the same facility list in this export for both \`area-urban-low-cost-nakajima\` and \`area-urban-low-cost-umemoto\`.\n`,
    "utf8",
  );

  console.log(
    `Wrote ${divisionRows.length} division rows, ${areaRows.length} area rows, ${homuRows.length} homucho rows → ${OUT}`,
  );
}

main();
