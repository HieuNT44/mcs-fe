/** Page title shown in the authenticated shell header (Japanese). */
export function headerPageTitleJa(pathname: string): string {
  if (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) {
    return "ダッシュボード";
  }
  if (pathname === "/facilities/roster" || pathname.startsWith("/facilities/roster/")) {
    return "拠点・エリア一覧";
  }
  if (pathname === "/hl-surveys" || pathname.startsWith("/hl-surveys/")) {
    return "調査データ";
  }
  if (pathname === "/settings/survey-indicators" || pathname.startsWith("/settings/survey-indicators/")) {
    return "調査指標の閾値";
  }
  if (pathname === "/settings" || pathname.startsWith("/settings/")) {
    return "設定";
  }
  if (pathname === "/profile/settings" || pathname.startsWith("/profile/settings/")) {
    return "プロフィール設定";
  }
  if (pathname === "/profile" || pathname.startsWith("/profile/")) {
    return "プロフィール";
  }
  return "MCS";
}
