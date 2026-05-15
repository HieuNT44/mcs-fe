# Account sheets (CSV)

Generated from `.docs/Facility_List_Master_27th_2026-02.md` + division/area map aligned with `Division_Leadership_Managers_27th_2026-02.md` Part B.

## Files

- **01-division-accounts.csv** — `division@example.com` + `division-{slug}@example.com` per parent division.
- **02-area-accounts.csv** — `area-{slug}@example.com` with `managed_facility_ids_json`.
- **03-homucho-accounts.csv** — `homucho-{code}@example.com` (code = GH001 / TK001 / ST001 / ENS001 … lowercased). `facility_id` = `facility-{code}` (unique per master row).

## Regenerate

```bash
node scripts/generate-account-sheets.mjs
```

## Hierarchy vs app `accessLevel`

| Sheet level | Meaning | `access_level_app` (current code) |
|-------------|---------|-------------------------------------|
| Level 3 Division / Management | Division scope or company-wide | 0 = `division@`, 1 = per-division |
| Level 2 Area Manager | Facilities in area | 2 |
| Level 1 Homucho | Single facility | 3 |

## Note on “33 divisions”

Master directory uses **14 parent divisions** (事業部) in Part B. If “33” refers to an internal business line taxonomy, add a column or join table later — not replaced in this export.

## Urban Low-Cost (TK)

Master lists all TK facilities under one Area label. Two directory rows (中島 / 梅本) share the same facility list in this export for both `area-urban-low-cost-nakajima` and `area-urban-low-cost-umemoto`.
