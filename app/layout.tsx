import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ソフトクリームガチャ",
  description: "ファミレスのソフトクリーム写真を1枚投稿すると、ガチャから誰かの1枚が出てくるアプリです。"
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
