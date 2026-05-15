import { Card } from "antd";
import Paragraph from "antd/es/typography/Paragraph";
import Title from "antd/es/typography/Title";

import { resolveAppRole } from "@/core/navigation/app-role";
import { getCurrentUser } from "@/features/auth/server";
import { listHomuchoRosterBindings, resolveRosterAreaForAreaManager } from "@/features/facilities";
import {
  AreaManagerSummaryDashboard,
  DivisionCompanySummaryDashboard,
  HomuchoSummaryDashboard,
} from "@/features/division-dashboard";
import {
  getAreaManagerDashboardSurveyBundleAction,
  getDivisionDashboardSurveyBundleAction,
  getHomuchoDashboardSurveyBundleAction,
} from "@/features/hl-surveys/actions/division-dashboard-survey-action";
import { AppPageBreadcrumb } from "@/features/shell";

export const metadata = {
  title: "ダッシュボード",
};

export default async function DashboardPage() {
  const user = await getCurrentUser();
  const role = user ? resolveAppRole(user.accessLevel) : null;

  if (role === "division") {
    const bundle = await getDivisionDashboardSurveyBundleAction();
    const hlSurveyTable = bundle.ok ? bundle.data.hlTable : null;
    const hlSurveyTablePrevious = bundle.ok ? bundle.data.hlTablePrevious : null;
    const staffSurveyTable = bundle.ok ? bundle.data.staffTable : null;
    const staffSurveyTablePrevious = bundle.ok ? bundle.data.staffTablePrevious : null;
    const hlSurveyWarnings = bundle.ok ? bundle.data.warnings : [bundle.message];
    return (
      <>
        <AppPageBreadcrumb />
        <DivisionCompanySummaryDashboard
          hlSurveyTable={hlSurveyTable}
          hlSurveyTablePrevious={hlSurveyTablePrevious}
          staffSurveyTable={staffSurveyTable}
          staffSurveyTablePrevious={staffSurveyTablePrevious}
          hlSurveyWarnings={hlSurveyWarnings}
        />
      </>
    );
  }

  if (role === "homucho" && user !== null) {
    const homuchoBindings = listHomuchoRosterBindings(user.facilityIds);
    if (homuchoBindings.length === 0) {
      return (
        <>
          <AppPageBreadcrumb />
          <Card>
            <Title level={3} style={{ marginTop: 0 }}>
              ダッシュボード
            </Title>
            <Paragraph style={{ marginBottom: 0 }}>
              プロフィールの facilityIds が施設マスタに未登録のため、施設ダッシュボードを表示できません。デモでは
              facility-gh254（江戸川鹿骨）などのIDを管理者に設定してください。
            </Paragraph>
          </Card>
        </>
      );
    }

    const bundle = await getHomuchoDashboardSurveyBundleAction();
    const hlSurveyTable = bundle.ok ? bundle.data.hlTable : null;
    const staffSurveyTable = bundle.ok ? bundle.data.staffTable : null;
    const staffSurveyTablePrevious = bundle.ok ? bundle.data.staffTablePrevious : null;
    const hlSurveyWarnings = bundle.ok ? bundle.data.warnings : [bundle.message];
    return (
      <>
        <AppPageBreadcrumb />
        <HomuchoSummaryDashboard
          homuchoBindings={homuchoBindings}
          hlSurveyTable={hlSurveyTable}
          staffSurveyTable={staffSurveyTable}
          staffSurveyTablePrevious={staffSurveyTablePrevious}
          hlSurveyWarnings={hlSurveyWarnings}
        />
      </>
    );
  }

  if (role === "area" && user !== null) {
    const roster = resolveRosterAreaForAreaManager(user.areaIds);
    if (roster === null) {
      return (
        <>
          <AppPageBreadcrumb />
          <Card>
            <Title level={3} style={{ marginTop: 0 }}>
              ダッシュボード
            </Title>
            <Paragraph style={{ marginBottom: 0 }}>
              担当エリアがマスタに紐づいていないため、エリアダッシュボードを表示できません。プロフィールのエリア割当（areaIds）を管理者に確認してください。
            </Paragraph>
          </Card>
        </>
      );
    }

    const bundle = await getAreaManagerDashboardSurveyBundleAction();
    const hlSurveyTable = bundle.ok ? bundle.data.hlTable : null;
    const hlSurveyTablePrevious = bundle.ok ? bundle.data.hlTablePrevious : null;
    const staffSurveyTable = bundle.ok ? bundle.data.staffTable : null;
    const staffSurveyTablePrevious = bundle.ok ? bundle.data.staffTablePrevious : null;
    const hlSurveyWarnings = bundle.ok ? bundle.data.warnings : [bundle.message];
    return (
      <>
        <AppPageBreadcrumb />
        <AreaManagerSummaryDashboard
          scopedRosterArea={roster}
          hlSurveyTable={hlSurveyTable}
          hlSurveyTablePrevious={hlSurveyTablePrevious}
          staffSurveyTable={staffSurveyTable}
          staffSurveyTablePrevious={staffSurveyTablePrevious}
          hlSurveyWarnings={hlSurveyWarnings}
        />
      </>
    );
  }

  return (
    <>
      <AppPageBreadcrumb />
      <Card>
        <Title level={3} style={{ marginTop: 0 }}>
          ダッシュボード
        </Title>
        <Paragraph style={{ marginBottom: 0 }}>
          ここにダッシュボードのウィジェットや一覧を配置します。
        </Paragraph>
      </Card>
    </>
  );
}
