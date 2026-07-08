import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ソフトクリーム交換",
  description: "ファミレスのソフトクリーム写真を1枚投稿すると、誰かの1枚が見られる交換アプリです。"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
