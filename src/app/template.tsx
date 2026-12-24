import type { ReactNode } from 'react';

/**
 * 路由切換進場動畫。
 * 為什麼只做進場：App Router 的 template 在切換時會直接重建，無法穩定地等待離場動畫，
 * 硬做離場會造成舊頁面閃現或延遲導覽，因此只提示「內容已切換」。
 *
 * 為什麼用 CSS 而非 motion：motion 會把初始的 opacity: 0 寫進靜態 HTML，
 * 第一次開站要等 JS 全部載完才看得到東西；CSS 版動畫相同，但 HTML 一到就播放。
 * min-h-screen：動畫期間 transform 會變成固定定位的基準，沒有高度時載入畫面會擠在頂端。
 */
export default function Template({ children }: { children: ReactNode }) {
  return <div className="min-h-screen animate-fade-up">{children}</div>;
}
