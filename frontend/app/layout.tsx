import type { Metadata } from "next";
import { Noto_Serif_JP } from "next/font/google";
import "./globals.css";

const notoSerifJp = Noto_Serif_JP({
  variable: "--font-noto-serif-jp",
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  display: "swap",
});

const title = "2027年 | 絵馬";
const description = "2027年は丁未(ひのと ひつじ)年、せっかくなので絵馬を奉納してみてはいかがでしょうか";

export const metadata: Metadata = {
  // OGP 画像など絶対 URL が必要な項目の基準
  metadataBase: new URL("https://ema.puranemone.com/"),
  title,
  description,
  icons: { icon: "/favicon.svg" },
  openGraph: {
    type: "website",
    locale: "ja_JP",
    siteName: "絵馬",
    title,
    description,
    images: ["/ogp.png"],
  },
  twitter: {
    card: "summary_large_image",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className={notoSerifJp.variable}>
      <body>{children}</body>
    </html>
  );
}
