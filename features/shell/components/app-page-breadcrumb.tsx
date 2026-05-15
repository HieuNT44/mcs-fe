"use client";

import { HomeOutlined } from "@ant-design/icons";
import Link from "next/link";
import { Fragment } from "react";
import { usePathname } from "next/navigation";

import styles from "./page-breadcrumb.module.scss";

function isDashboardRoot(pathname: string): boolean {
  return pathname === "/dashboard" || pathname === "/dashboard/";
}

export type AppPageBreadcrumbParent = {
  label: string;
  href: string;
};

export type AppPageBreadcrumbProps = {
  /**
   * Current page title (Japanese). Omit on `/dashboard` root only.
   * Required on all other authenticated routes so the trail ends with `/ …`.
   */
  currentPageLabel?: string;
  /**
   * Clickable segments after 「ダッシュボード」and before the current page
   * (e.g. `/profile/settings` → プロフィール → /profile).
   */
  parents?: AppPageBreadcrumbParent[];
  className?: string;
};

/**
 * Home icon + 「ダッシュボード」; on non-dashboard routes adds `/` + optional `parents` + current label.
 * `/dashboard` shows only icon + 「ダッシュボード」（no `/ 現在ページ」）.
 */
export function AppPageBreadcrumb({
  currentPageLabel,
  parents,
  className,
}: AppPageBreadcrumbProps) {
  const pathname = usePathname();
  const dashboardOnly = isDashboardRoot(pathname);

  const rootClass =
    className === undefined || className === ""
      ? styles.PageBreadcrumb
      : `${styles.PageBreadcrumb} ${className}`;

  const variant = dashboardOnly ? "dashboard-root" : "nested";

  return (
    <nav
      aria-label="パンくずリスト"
      className={rootClass}
      data-variant={variant}
    >
      <ol className={styles.PageBreadcrumb__list}>
        <li className={styles.PageBreadcrumb__item}>
          <HomeOutlined className={styles.PageBreadcrumb__homeIcon} aria-hidden />
          {dashboardOnly ? (
            <span className={styles.PageBreadcrumb__current} aria-current="page">
              ダッシュボード
            </span>
          ) : (
            <>
              <Link href="/dashboard" className={styles.PageBreadcrumb__link}>
                ダッシュボード
              </Link>
              <span className={styles.PageBreadcrumb__sep} aria-hidden>
                /
              </span>
              {(parents ?? []).map((p) => (
                <Fragment key={p.href}>
                  <Link href={p.href} className={styles.PageBreadcrumb__link}>
                    {p.label}
                  </Link>
                  <span className={styles.PageBreadcrumb__sep} aria-hidden>
                    /
                  </span>
                </Fragment>
              ))}
              <span className={styles.PageBreadcrumb__current} aria-current="page">
                {currentPageLabel ?? ""}
              </span>
            </>
          )}
        </li>
      </ol>
    </nav>
  );
}
