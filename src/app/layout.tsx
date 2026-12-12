
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://qt.sarangchurch.ca"),

  title: {
    default: "사랑교회 말씀묵상",
    template: "%s | 사랑교회 말씀묵상",
  },

  description:
    "내가 말씀을 읽고, 말씀이 나를 읽어가는 시간 – 몬트리올 사랑교회 말씀묵상(QT)",

  appleWebApp: {
    capable: true,
    title: "사랑 말씀묵상",
    statusBarStyle: "default",
  },

  openGraph: {
    type: "website",
    locale: "ko_KR",
    url: "https://qt.sarangchurch.ca",
    siteName: "사랑교회 말씀묵상",
    title: "사랑교회 말씀묵상 (Sarang QT)",
    description:
      "내가 말씀을 읽고, 말씀이 나를 읽어가는 시간 – 오늘의 말씀과 묵상 가이드",
  },

  twitter: {
    card: "summary_large_image",
    title: "사랑교회 말씀묵상 (Sarang QT)",
    description: "내가 말씀을 읽고, 말씀이 나를 읽어가는 시간",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
