"use client";

import { Tag } from "antd";
import type { ReactNode } from "react";

import type { AreaManagerMockFacilityIssue } from "../lib/area-manager-solutions-mock";

import styles from "./area-manager-solutions-panel.module.scss";

const SEVERITY_LABEL: Record<AreaManagerMockFacilityIssue["severity"], string> = {
  high: "高",
  medium: "中",
  low: "低",
};

function severityTag(severity: AreaManagerMockFacilityIssue["severity"]): ReactNode {
  const label = SEVERITY_LABEL[severity];
  if (severity === "high") {
    return (
      <Tag className={styles.severityTagHigh} bordered={false}>
        {label}
      </Tag>
    );
  }
  if (severity === "medium") {
    return (
      <Tag className={styles.severityTagMedium} bordered={false}>
        {label}
      </Tag>
    );
  }
  return (
    <Tag className={styles.severityTagLow} bordered={false}>
      {label}
    </Tag>
  );
}

export type SolutionIssueCardProps = {
  issue: AreaManagerMockFacilityIssue;
};

export function SolutionIssueCard({ issue }: SolutionIssueCardProps) {
  return (
    <li className={styles.issueItem}>
      <div className={styles.issueHeader}>
        <p className={styles.issueTitleJa}>{issue.titleJa}</p>
        {severityTag(issue.severity)}
      </div>
      <p className={styles.issueDetail}>{issue.detailJa}</p>
      <p className={styles.issueSource}>{issue.sourceLabel}</p>
    </li>
  );
}
