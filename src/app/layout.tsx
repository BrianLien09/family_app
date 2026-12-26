import type { Metadata, Viewport } from "next";
import { Outfit } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import MobileTabBar from "@/components/MobileTabBar";
import ToasterContext from '@/components/ToasterContext';
import PWAUpdateProvider from '@/components/PWAUpdateProvider';
import MotionProvider from '@/components/MotionProvider';

const outfit = Outfit({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Family Hub",
  description: "紀錄重要日期與食譜轉換",
  manifest: "/family_app/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Family Hub",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // 沒有 cover 時 env(safe-area-inset-*) 一律是 0，瀏海與手勢列的留白都不會生效
  viewportFit: "cover",
  // Android 鍵盤跳出時縮小版面，抽屜裡的輸入框才不會被蓋住
  interactiveWidget: "resizes-content",
  // 改為大地色系暖米背景，與 Woven & Weft UI 設計語言一致
  themeColor: "#e6e2d8",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-TW">
      {/* 登入確認與資料同步一定會連這兩個網域，先建立連線可省下一次來回 */}
      <link rel="preconnect" href="https://identitytoolkit.googleapis.com" crossOrigin="anonymous" />
      <link rel="preconnect" href="https://firestore.googleapis.com" crossOrigin="anonymous" />

      <body className={`${outfit.className} antialiased selection:bg-orange-200 selection:text-orange-900`}>
        <MotionProvider>
          <main className="min-h-screen relative z-10">
            {children}
          </main>
          <Navbar />
          <MobileTabBar />
          <ToasterContext />
          <PWAUpdateProvider />
        </MotionProvider>
      </body>
    </html>
  );
}
