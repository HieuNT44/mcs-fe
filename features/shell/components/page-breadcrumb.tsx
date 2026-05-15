import Link from "next/link";

import styles from "./page-breadcrumb.module.scss";

export type PageBreadcrumbSegment = {
  label: string;
  /** Ignored on the last segment (always rendered as the current page). */
  href?: string;
};

export type PageBreadcrumbProps = {
  items: PageBreadcrumbSegment[];
  className?: string;
};

/**
 * Minimal breadcrumb: gray parent segments + "/" separators; current segment #0A0A0A (14px).
 */
export function PageBreadcrumb({ items, className }: PageBreadcrumbProps) {
  if (items.length === 0) {
    return null;
  }

  const rootClass =
    className === undefined || className === ""
      ? styles.PageBreadcrumb
      : `${styles.PageBreadcrumb} ${className}`;

  return (
    <nav aria-label="パンくずリスト" className={rootClass}>
      <ol className={styles.PageBreadcrumb__list}>
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          const key = `${index}-${item.href ?? ""}-${item.label}`;

          return (
            <li key={key} className={styles.PageBreadcrumb__item}>
              {!isLast ? (
                item.href !== undefined && item.href !== "" ? (
                  <Link href={item.href} className={styles.PageBreadcrumb__link}>
                    {item.label}
                  </Link>
                ) : (
                  <span className={styles.PageBreadcrumb__link}>{item.label}</span>
                )
              ) : (
                <span className={styles.PageBreadcrumb__current} aria-current="page">
                  {item.label}
                </span>
              )}
              {!isLast ? (
                <span className={styles.PageBreadcrumb__sep} aria-hidden>
                  /
                </span>
              ) : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
