import type { HlDashboardEvalBadge } from "./hl-dashboard-eval-badges";
import type { StaffFacilityThemeSummary } from "./staff-facility-theme-groups";

function formatAbsNumber(value: number, decimals: number): string {
  const factor = 10 ** decimals;
  const n = Math.round(Math.abs(value) * factor) / factor;
  return n.toFixed(decimals);
}

function isStrictlyLess(a: number, b: number): boolean {
  return a < b - 1e-9;
}

/**
 * Facility staff survey dashboard headline badges: danger when a theme mean is in the worst
 * band, and yellow warnings when a theme mean **decreased** vs the previous survey document.
 */
export function buildStaffDashboardEvalBadges(args: {
  themes: readonly StaffFacilityThemeSummary[];
  previousThemes: readonly StaffFacilityThemeSummary[] | null;
}): HlDashboardEvalBadge[] {
  const dangers: HlDashboardEvalBadge[] = [];
  const warnings: HlDashboardEvalBadge[] = [];

  for (const t of args.themes) {
    if (t.band === "bad") {
      dangers.push({
        key: `staff-theme-${t.key}-danger`,
        tone: "danger",
        messageJa: `「${t.labelJa}」のテーマ平均が基準を下回る水準です。現場の声を踏まえた支援と是正を検討してください。`,
      });
    }
  }

  if (args.previousThemes !== null) {
    const prevByKey = new Map(args.previousThemes.map((p) => [p.key, p]));
    for (const t of args.themes) {
      if (t.band === "bad") {
        continue;
      }
      if (t.average === null || Number.isNaN(t.average)) {
        continue;
      }
      const p = prevByKey.get(t.key);
      if (p === undefined || p.average === null || Number.isNaN(p.average)) {
        continue;
      }
      if (isStrictlyLess(t.average, p.average)) {
        const d = t.average - p.average;
        warnings.push({
          key: `staff-theme-${t.key}-warn`,
          tone: "warning",
          messageJa: `「${t.labelJa}」のテーマ平均（5点満点）は前回調査より${formatAbsNumber(d, 2)}pt低下しています。内容を確認し、改善を進めてください。`,
        });
      }
    }
  }

  return [...dangers, ...warnings];
}
