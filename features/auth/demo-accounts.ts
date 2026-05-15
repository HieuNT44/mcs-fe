/**
 * Demo credentials shown on /login for customer demos.
 * Keep `scripts/seed-firebase-test-users.mjs` SEED_USERS + SEED_PASSWORD in sync.
 */
export const DEMO_AUTH_PASSWORD = "McsDemo2026!";

export const LOGIN_PAGE_DEMO_ACCOUNTS = [
  {
    labelJa: "全社（Division / Management）",
    email: "division@example.com",
  },
  {
    labelJa: "東京・神奈川第1（Area）",
    email: "area-tokyo-kanagawa-1@example.com",
  },
  {
    labelJa: "GH254 江戸川鹿骨（Homucho）",
    email: "homucho-gh254@example.com",
  },
] as const;
