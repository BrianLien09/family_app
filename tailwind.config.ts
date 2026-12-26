import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  // hover 樣式只給有滑鼠的裝置，手機點過後才不會卡在 hover 狀態
  future: {
    hoverOnlyWhenSupported: true,
  },
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
      },
      // 與 src/lib/motion.ts 的 EASE_OUT 相同，讓 CSS 過渡與 motion 動畫手感一致
      transitionTimingFunction: {
        "out-expo": "cubic-bezier(0.16, 1, 0.3, 1)",
      },
      // 與 src/lib/motion.ts 的 DURATION 刻度一致，避免 CSS 過渡另外長出 200ms／300ms 等第二套節奏
      transitionDuration: {
        fast: "150ms",
        base: "250ms",
        slow: "400ms",
      },
      // 對應 motion.ts 的 fadeUp。頁面進場用 CSS 播放，靜態 HTML 一到就能動，不必等 JS
      keyframes: {
        "fade-up": {
          from: { opacity: "0", transform: "translateY(8px)" },
        },
      },
      animation: {
        "fade-up": "fade-up 250ms cubic-bezier(0.16, 1, 0.3, 1) backwards",
      },
    },
  },
  plugins: [],
};
export default config;
