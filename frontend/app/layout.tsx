import type { Metadata } from "next";
import { Noto_Serif_JP } from "next/font/google";
import "./globals.css";

const notoSerifJp = Noto_Serif_JP({
  variable: "--font-noto-serif-jp",
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "2027年 | 絵馬",
  description: "2027年は丁未(ひのと ひつじ)年、せっかくなので絵馬を奉納してみてはいかがでしょうか",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className={notoSerifJp.variable}>
      <body>{children}</body>
    </html>
  );
}
