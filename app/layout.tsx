import type { Metadata } from "next";
import "antd/dist/reset.css";
import "./globals.css";
import { AppProviders } from "./theme/AppProviders";

export const metadata: Metadata = {
  title: {
    default: "MCS",
    template: "%s | MCS",
  },
  description: "MCSグループ社内向けポータル",
  icons: {
    icon: [{ url: "/logo_header.svg", type: "image/svg+xml" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
