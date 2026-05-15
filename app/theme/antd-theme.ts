import type { ThemeConfig } from "antd";

/**
 * SmartHR design tokens mapped to Ant Design's ThemeConfig.
 * Keep this in sync with `DESIGN.md` and `app/globals.css`.
 */
export const SMARTHR_TOKENS = {
  brand: "#00C4CC",
  productMain: "#0077C7",
  danger: "#E01E5A",
  warning: "#FFCC17",
  link: "#0071C1",
  textBlack: "#23221E",
  textGrey: "#706D65",
  textDisabled: "#C1BDB7",
  stone01: "#F8F7F6",
  stone02: "#EDEBE8",
  stone03: "#AAA69F",
  stone04: "#4E4C49",
  surface: "#FFFFFF",
  borderDefault: "#D6D3D0",
} as const;

const FONT_FAMILY =
  'AdjustedYuGothic, "Yu Gothic", YuGothic, "Hiragino Sans", sans-serif';

export const smarthrAntdTheme: ThemeConfig = {
  token: {
    colorPrimary: SMARTHR_TOKENS.productMain,
    colorInfo: SMARTHR_TOKENS.productMain,
    colorError: SMARTHR_TOKENS.danger,
    colorWarning: SMARTHR_TOKENS.warning,
    colorLink: SMARTHR_TOKENS.link,
    colorTextBase: SMARTHR_TOKENS.textBlack,
    colorBgBase: SMARTHR_TOKENS.surface,
    colorBgLayout: SMARTHR_TOKENS.stone01,
    colorBorder: SMARTHR_TOKENS.borderDefault,
    colorBorderSecondary: SMARTHR_TOKENS.stone02,

    fontFamily: FONT_FAMILY,
    fontSize: 16,

    borderRadius: 6,
    borderRadiusSM: 4,
    borderRadiusLG: 8,

    lineHeight: 1.5,
    lineHeightHeading1: 1.25,
    lineHeightHeading2: 1.25,
    lineHeightHeading3: 1.5,

    controlHeight: 40,
    controlHeightSM: 32,
    controlHeightLG: 48,
  },
  components: {
    Button: {
      fontWeight: 700,
      primaryShadow: "none",
      defaultBorderColor: SMARTHR_TOKENS.productMain,
      defaultColor: SMARTHR_TOKENS.productMain,
      dangerColor: "#FFFFFF",
    },
    Input: {
      activeBorderColor: SMARTHR_TOKENS.productMain,
      hoverBorderColor: SMARTHR_TOKENS.productMain,
      activeShadow: `0 0 0 2px ${SMARTHR_TOKENS.productMain}33`,
    },
    Table: {
      headerBg: SMARTHR_TOKENS.stone02,
      headerColor: SMARTHR_TOKENS.textBlack,
      rowHoverBg: SMARTHR_TOKENS.stone01,
      borderColor: SMARTHR_TOKENS.borderDefault,
    },
    Layout: {
      bodyBg: SMARTHR_TOKENS.stone01,
      headerBg: SMARTHR_TOKENS.surface,
      siderBg: SMARTHR_TOKENS.surface,
      /** Default antd uses `controlHeightLG * 1.25` (≈60px); shell expects 16px per DESIGN.md. */
      headerPadding: "0 16px",
      headerHeight: 64,
    },
    Menu: {
      itemBg: "transparent",
      itemSelectedBg: "#E6F2FB",
      itemSelectedColor: SMARTHR_TOKENS.productMain,
      itemHoverBg: "#F1F7FC",
      itemHoverColor: SMARTHR_TOKENS.productMain,
      itemActiveBg: "#E6F2FB",
      itemBorderRadius: 10,
    },
    Typography: {
      colorText: SMARTHR_TOKENS.textBlack,
      colorTextSecondary: SMARTHR_TOKENS.textGrey,
    },
  },
};
