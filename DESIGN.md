# DESIGN.md — SmartHR

> SmartHR（https://smarthr.jp/）のデザイン仕様書。
> SmartHR Design System（https://smarthr.design/）の公式デザイントークンに基づく。

---

## 1. Visual Theme & Atmosphere

- **デザイン方針**: クリーンで信頼感のある業務UI。装飾を排し、コンテンツと操作性を優先するミニマルなデザイン
- **密度**: 情報密度が高い業務アプリケーション向け。余白はあるが、コンパクトに情報を表示
- **キーワード**: 信頼性、明快、効率的、アクセシブル、ニュートラル
- **特徴**: ウォームグレー（Stone系）を基調とした柔らかいニュートラルカラー。純粋なグレーではなく暖色寄りのトーン

---

## 2. Color Palette & Roles

### Primary（ブランドカラー）

- **SmartHR Blue** (`#00C4CC`): ブランドアイデンティティカラー。ロゴ、イラスト、チャート等に使用。テキストやUI要素には非推奨（白背景でのコントラスト不足）
- **Product Main** (`#0077C7`): プロダクトUIのプライマリカラー。ボタン、アクティブ状態、フォーカスリングに使用

### Semantic（意味的な色）

- **Danger** (`#E01E5A`): エラー、削除操作、バリデーションエラー
- **Warning** (`#FFCC17`): 警告、注意喚起

### Interactive（インタラクティブ）

- **Text Link** (`#0071C1`): テキストリンクの色
- **Orange Accent** (`#FF9900`): アクセントカラー、注目を引く要素

### Neutral — Stone Scale（ウォームグレー）

- **Text Black** (`#23221E`): 本文テキスト、見出し
- **Text Grey** (`#706D65`): 補足テキスト、セカンダリラベル
- **Text Disabled** (`#C1BDB7`): 無効状態のテキスト
- **Stone 01** (`#F8F7F6`): ページ背景（COLUMN トークン）
- **Stone 02** (`#EDEBE8`): テーブルヘッダー背景（HEAD トークン）
- **Stone 03** (`#AAA69F`): 補助的なボーダー、アイコン
- **Stone 04** (`#4E4C49`): 濃いグレーテキスト

### Surface & Borders

- **White** (`#FFFFFF`): コンポーネントのベース背景
- **Border** (`#D6D3D0`): 区切り線、入力欄の枠
- **Over Background** (`#F2F1F0`): BACKGROUND 上のグルーピング面
- **Action Background** (`#D6D3D0`): テーブル一括操作エリアの背景

### Chart Colors

- `#00C4CC`, `#FFCD00`, `#FF9100`, `#E65537`, `#2D4B9B`, `#2D7DF0`, `#69D7FF`, `#4BB47D`, `#05878C`

---

## 3. Typography Rules

### 3.1 和文フォント

- **ゴシック体**: 游ゴシック（Yu Gothic / YuGothic）を公式推奨
- Windows での表示品質を確保するため、`@font-face` で Medium ウェイトを通常ウェイトにマッピング

```css
@font-face {
  font-family: AdjustedYuGothic;
  font-weight: 400;
  src: local("Yu Gothic Medium");
}

@font-face {
  font-family: AdjustedYuGothic;
  font-weight: 700;
  src: local("Yu Gothic Bold");
}
```

### 3.2 欧文フォント

- 游ゴシック内蔵の欧文グリフをそのまま使用（別途欧文フォントの指定なし）
- デザインシステムサイトは `system-ui` を使用

### 3.3 font-family 指定

```css
/* 公式推奨（コーポレートサイト） */
font-family: AdjustedYuGothic, "Yu Gothic", YuGothic, "Hiragino Sans", sans-serif;

/* デザインシステムサイト */
font-family: system-ui, sans-serif;
```

**フォールバックの考え方**:

- `AdjustedYuGothic` → Windows での游ゴシック Medium マッピング
- `Yu Gothic` → Windows ネイティブ
- `YuGothic` → macOS ネイティブ（引用符なし）
- `Hiragino Sans` → macOS フォールバック
- `sans-serif` → 最終フォールバック

### 3.4 文字サイズ・ウェイト階層

ベースサイズ: `16px`（1rem）。スケール係数: `scaleFactor / (scaleFactor + diff)` rem（scaleFactor = 6）

| Role      | Token | Size            | Weight | Line Height | Letter Spacing | 備考               |
| --------- | ----- | --------------- | ------ | ----------- | -------------- | ------------------ |
| Display   | XXL   | 2rem (32px)     | 700    | 1.25        | 0              | ページタイトル     |
| Heading 1 | XL    | 1.5rem (24px)   | 700    | 1.25        | 0              | セクション見出し   |
| Heading 2 | L     | 1.2rem (19.2px) | 700    | 1.5         | 0              | サブ見出し         |
| Body      | M     | 1rem (16px)     | 400    | 1.5         | 0              | 本文（標準）       |
| Small     | S     | 0.857rem (13.7px) | 400  | 1.5         | 0              | 補足テキスト       |
| Caption   | XS    | 0.75rem (12px)  | 400    | 1.5         | 0              | キャプション、注釈 |
| Smallest  | XXS   | 0.667rem (10.7px) | 400  | 1.5         | 0              | バッジ、ラベル     |

### 3.5 行間・字間

- **本文の行間 (line-height)**: `1.5`（NORMAL トークン）
- **見出しの行間**: `1.25`（TIGHT トークン）
- **リラックスした行間**: `1.75`（RELAXED トークン。コードブロック等に使用）
- **字間 (letter-spacing)**: `0`（デフォルト）。ナビゲーションやラベルで `0.1rem` を使用する場合あり

**ガイドライン**:

- SmartHR は業務UIのため、情報密度を優先して `line-height: 1.5` を標準としている
- 長文の読み物コンテンツには `1.75`（RELAXED）を推奨

### 3.6 禁則処理・改行ルール

```css
overflow-wrap: break-word;
```

- 業務アプリケーションのため、長いテキストや URL の折り返しに対応
- 特別な禁則処理の指定はデザイントークンに含まれていない（ブラウザデフォルトに依存）

### 3.7 OpenType 機能

- デザイントークンに OpenType 機能の指定なし
- 游ゴシックのデフォルトカーニングをそのまま使用

### 3.8 縦書き

- 該当なし。SmartHR は横書きのみ

---

## 4. Component Stylings

### Buttons

**Primary**

- Background: `#0077C7`
- Text: `#FFFFFF`
- Border Radius: 6px
- Font Size: 1rem (16px)
- Font Weight: 700
- Padding: 8px 16px

**Secondary**

- Background: `transparent`
- Text: `#0077C7`
- Border: 1px solid `#0077C7`
- Border Radius: 6px

**Danger**

- Background: `#E01E5A`
- Text: `#FFFFFF`
- Border Radius: 6px

### Inputs

- Background: `#FFFFFF`
- Border: 1px solid `#D6D3D0`
- Border (focus): 2px solid `#0077C7`
- Border Radius: 6px
- Font Size: 1rem (16px)
- Padding: 8px 12px

### Tables

- Header Background: `#EDEBE8`（HEAD トークン）
- Row Background: `#FFFFFF`
- Row Background (alternate): `#F8F7F6`（COLUMN トークン）
- Border: 1px solid `#D6D3D0`
- Action Background: `#D6D3D0`（一括操作エリア）

---

## 5. Layout Principles

### Spacing Scale

SmartHR Design System は 8px ベースのスペーシングスケールを使用。

| Token | Value          |
| ----- | -------------- |
| XS    | 4px (0.25rem)  |
| S     | 8px (0.5rem)   |
| M     | 16px (1rem)    |
| L     | 24px (1.5rem)  |
| XL    | 32px (2rem)    |
| XXL   | 40px (2.5rem)  |

### Container

- プロダクトUI: 全幅（サイドバー + メインコンテンツ構成）
- コーポレートサイト: max-width を使用
- **プロフィール設定**（`/profile/settings`）: メインコンテンツ内は**全幅**（`w-full min-w-0 max-w-full`）。フォームは **Tailwind + `var(--*)`** と Ant Design コンポーネントで構成する。
- **プロフィール基本情報フォームのフッター操作**: 右寄せ。並びは **キャンセル（左）→ 保存（右）**。キャンセルは **Danger（Primary + danger）** — §4 Buttons の Danger（背景 `#E01E5A`、文字 `#FFFFFF`）に合わせる。保存は **Primary**（`#0077C7`）。
- **パスワード変更タブ**: 上記と同じフッター配置（**キャンセル** → **パスワードを更新**）。フォーム縦方向の `Space` は基本情報タブと同様に詰める（`size={0}` + `Form` vertical）。

---

## 6. Depth & Elevation

SmartHR Design System にはシャドウトークンが定義されている（`/products/design-tokens/shadow`）。

| Level | Shadow                              | 用途                       |
| ----- | ----------------------------------- | -------------------------- |
| 0     | none                                | フラットな要素             |
| 1     | `0 2px 4px rgba(0, 0, 0, 0.1)`      | カード、ドロップダウン     |
| 2     | `0 4px 8px rgba(0, 0, 0, 0.15)`     | モーダル、ダイアログ       |

---

## 7. Do's and Don'ts

### Do（推奨）

- Windows での游ゴシック表示には必ず `AdjustedYuGothic` の `@font-face` トリックを使う
- テキストカラーは `#23221E`（Text Black）を使い、純粋な `#000000` は避ける
- ニュートラルカラーは Stone 系（ウォームグレー）を使用する
- ブランドカラー `#00C4CC` はイラスト・チャート用とし、UIの操作要素には `#0077C7`（Product Main）を使う
- アクセシビリティを重視し、色のコントラスト比は WCAG AA 以上を確保する

### Don't（禁止）

- ブランドカラー `#00C4CC` をテキストや小さなUI要素に使わない（白背景でコントラスト不足）
- 游ゴシックを `@font-face` なしで `font-weight: 400` 指定しない（Windows で細く表示される）
- 純粋なグレー（`#808080` 等）を使わない。Stone 系のウォームグレーを使う
- テキストリンクの色を `#0077C7` と混同しない。リンクは `#0071C1` を使用する

---

## 8. Responsive Behavior

### Breakpoints

SmartHR Design System にはメディアクエリトークンが定義されている。

| Name    | Width        | 説明           |
| ------- | ------------ | -------------- |
| SP      | ≤ 599px      | スマートフォン |
| Tablet  | 600px–959px  | タブレット     |
| Desktop | ≥ 960px      | デスクトップ   |

### タッチターゲット

- 最小サイズ: 44px × 44px

---

## 9. Agent Prompt Guide

### クイックリファレンス

```
Brand Color: #00C4CC（ロゴ・チャート用、UIには使わない）
Product Main: #0077C7
Text Color: #23221E
Text Secondary: #706D65
Link Color: #0071C1
Background: #F8F7F6
Surface: #FFFFFF
Border: #D6D3D0
Danger: #E01E5A
Font: AdjustedYuGothic, "Yu Gothic", YuGothic, "Hiragino Sans", sans-serif
Body Size: 16px (1rem)
Line Height: 1.5
```

### プロンプト例

```
SmartHR のデザインシステムに従って、従業員一覧テーブルを作成してください。
- フォント: AdjustedYuGothic, "Yu Gothic", YuGothic, "Hiragino Sans", sans-serif
- テキスト色: #23221E
- テーブルヘッダー背景: #EDEBE8
- ボーダー: 1px solid #D6D3D0
- プライマリボタン: 背景 #0077C7、テキスト #FFFFFF、角丸 6px
- 行間: line-height: 1.5
- @font-face で游ゴシック Medium を 400 にマッピングすること
```

---

## 10. Implementation in this project

This project ships SmartHR tokens via three layers:

| Layer | File | Purpose |
| ----- | ---- | ------- |
| CSS Variables | `app/globals.css` (`@theme` block) | Source of truth — consumed by Tailwind utilities and raw CSS/SCSS |
| Ant Design Theme | `app/theme/antd-theme.ts` | Maps SmartHR tokens to antd `ThemeConfig` |
| Provider | `app/theme/AppProviders.tsx` | Wraps the app with `AntdRegistry` + `ConfigProvider` |

### Adding a new SmartHR token

1. Define the value once in `app/globals.css` `@theme { ... }`.
2. Reference it from Tailwind via the utility class (e.g. `bg-stone-01`).
3. Mirror critical UI tokens in `app/theme/antd-theme.ts` so antd components stay in sync.

### Tailwind + Ant Design coexistence

- Ant Design's CSS-in-JS is rendered through `AntdRegistry` so styles ship correctly during SSR.
- Tailwind utilities are written **on the outer wrappers** (Layout/Grid/Spacing).
- Avoid overriding antd component internals with Tailwind utilities; instead use the antd theme tokens or `styles` prop.
- **色・フォント・余白の単一ソース**は `@theme` の CSS 変数（`--color-*`, `--text-*`, `--spacing-*` 等）。コンポーネントでは `className="text-[var(--color-text-grey)]"` のように参照し、変更は `globals.css`（と必要に応じて `antd-theme.ts`）のみでよい。
