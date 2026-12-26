# CLAUDE.md

本檔是這個專案唯一的規則來源；`AGENTS.md` 只導向此檔，不要在那裡另外撰寫規則。

## 專案概覽

Family Hub：Next.js 16（App Router）+ React 19 + TypeScript strict 的家庭工具，提供總覽／行事曆、食譜、家庭帳本、購買紀錄與開發日誌。Tailwind CSS 3（Woven & Weft 大地色系）、`motion` 動畫、Firebase（Firestore + Auth）、靜態匯出部署到 GitHub Pages。

## 常用指令

```bash
npm install              # 安裝相依套件
npm run dev              # 啟動開發伺服器
npm run lint             # 執行 ESLint
npx tsc --noEmit         # 執行 TypeScript 型別檢查
npm run build            # 建置 Next.js 靜態匯出至 out/
npm run deploy           # 建置並發佈 out/ 至 gh-pages
npm run changelog        # 依 commit 更新開發日誌並同步版本號
npm run release:preview  # 預覽下一個 GitHub Release（唯讀）
node --test tests/*.test.mjs
node --test tests/sync.test.mjs
node --test --test-name-pattern="即時更新" tests/sync.test.mjs
```

- 測試使用 Node.js 內建 `node:test`、`assert` 與 TypeScript transpile，不連線正式 Firebase；`package.json` 沒有 `test` script。
- 開發伺服器使用預設 Turbopack，不要加入 `--webpack`；正式建置仍使用 Webpack。GitHub Pages 本機預覽路徑為 `http://localhost:3000/family_app`。
- 提交前依序確認：`npx tsc --noEmit`、`npm run lint`、`node --test tests/*.test.mjs`、`npm run build`。受限 Windows 環境若出現測試子程序 `spawn EPERM`，改用 `node --test --experimental-test-isolation=none tests/*.test.mjs`；型別檢查可加 `--incremental false` 避開快取檔寫入限制。

## 架構與資料流程

- `src/app/` 是路由頁面；`layout.tsx` 掛載 `MotionProvider`、Navbar、Toast 與 PWA 更新提示。頁面組合 `src/components/` 的功能 UI，透過 `src/hooks/` 存取資料，Firebase 初始化與轉換工具在 `src/lib/`，共用型別集中於 `src/types/index.ts`。路徑別名用 `@/`。
- 修改資料行為時，先追蹤頁面使用的 Hook 到 Firestore 實作，避免只改 UI 而漏掉同步或快取邏輯。
- `useSharedCollection` 是資料 Hook 的即時同步與快取層：登入後監聽頂層家庭共用 Firestore 集合，以 UID 區分 LocalStorage 快取；帳號切換會清除記憶體資料並隔離舊監聽結果。各功能 Hook 負責集合操作與領域邏輯；行程、食譜、帳本刪除包含樂觀更新與復原 toast。
- 快取優先顯示：`src/lib/sessionProfile.ts` 記住上次登入的帳號，`watchSession` 在 Auth 確認前先回報它，讓 Hook 立即顯示該帳號快取；確認為登出或其他帳號時清空。畫面判斷登入用 `hasSession()`，寫入前用 `await ensureSignedIn()`，不要直接檢查 `auth.currentUser`，否則確認期間會誤判成未登入。
- Firestore SDK 一律經 `src/lib/firestore.ts` 的 `loadFirestore`／`withFirestore` 動態載入，新用到的函式加進 `firestoreApi.ts`；其他檔案只能 `import type`，否則整包 SDK 會回到初始載入。`recharts`（`ExpenseCharts.tsx`）、`html2canvas`、`jspdf` 同樣只能動態載入。
- Firebase Auth 的用戶端檢查不是資料安全邊界，實際存取權由 Firestore Rules 控制；Rules 未納入此 repository，新增或變更集合時需確認已部署的 Rules 允許家庭帳號存取。
- `next.config.ts` 使用 `output: "export"` 與 `basePath: "/family_app"`，沒有 Next.js server runtime。`NEXT_PUBLIC_FIREBASE_*` 設定放在本機 `.env.local` 或 GitHub Actions；完整變數清單見 `README.md`。
- PWA 由 `@ducanh2912/next-pwa` 建置，開發模式停用；驗證 Service Worker 請執行 production build。`public/sw.js` 與 `public/workbox-*.js` 為產生檔，不要手動修改。
- 每日行程 LINE 提醒已移出本儲存庫，改由個人通知中樞 notify-hub（`02_Tools/notify-hub`）的 `family-line` 任務執行：台灣時間 22:00，週一至週六提醒隔日行程、週日提醒下週總覽；沒有行程也會發送並附隨機小叮嚀（行程與叮嚀必須合成同一則訊息，LINE 以收件人數計費）；以 Firestore REST 讀取 `schedules`。修改 `schedules` 的欄位結構時，要同步更新 notify-hub 的 `src/jobs/family-line/`，否則提醒會讀不到資料。
- `Immersive Mode`（`useImmersiveMode`）：Modal 開啟時鎖定 body 捲動，手機寬度（< 768px）另外隱藏 Navbar 與底部分頁列，桌面保留並由遮罩壓暗；卸載時還原。鎖定時以 `--scrollbar-gap` 補回桌面捲軸寬度，新增 fixed 靠右的元件要一併扣掉，否則開彈窗時會位移。

- 外框尺寸集中在 `globals.css` 的 `:root`：`--app-bar-space`（導覽列高度＋上方安全區）、`--tab-bar-gap`、`--floating-bottom`、`--page-bottom`，不要在元件寫死 70px 或 `env(safe-area-inset-*)`。安全區依賴 `layout.tsx` 的 `viewportFit: "cover"`，不可移除。
- 手機導覽使用底部液態玻璃分頁列 `MobileTabBar`，桌面使用 `Navbar`，兩者共用 `src/lib/navItems.ts`。固定在畫面底部的元件要以 `--floating-bottom`（`globals.css`）定位，才不會被分頁列蓋住。

## 程式碼規範

- 型別：元件 props 與物件用 `interface`，聯集與函式簽章用 `type`；共用型別放 `src/types/index.ts`。禁止 `any`、`@ts-ignore`、`eslint-disable`。
- 命名：元件檔 PascalCase、hook／工具檔 camelCase；布林用 `is*`／`has*`／`should*`；事件處理 `handle*`／`on*`；常數 UPPER_SNAKE_CASE。
- 元件順序：hooks → 衍生值（useMemo／useCallback）→ handler → 載入狀態早退 → JSX。需要 hook 的檔案必須加 `'use client'`。
- 不引入全域狀態庫；UI 狀態用 local state，資料用 custom hooks。
- 非同步操作一律 try-catch，失敗時 `toast.error` 並回復樂觀更新，不使用 `alert()`。
- 程式碼註解使用繁體中文台灣用語，說明「為什麼」而非「做了什麼」；刪除未使用的程式碼，不註解保留。
- 行內樣式（inline style）不使用 `background` 等縮寫屬性，拆成 `backgroundColor`、`backgroundImage`；在多個主要狀態（loading／內容／錯誤）間切換的外層容器要加唯一 `key`。

## UI 規範

**設計系統（Woven & Weft 大地色系）**
- 背景 `#e6e2d8`、卡片 `#f0ece1`、邊框 `#dcd0c2`（常用 dashed）、文字 `#3d3a36`、次要文字 `#5f6368`。
- 主色鐵鏽 `#b87e6b`、輔色石板藍 `#5f7186`、警示 `#9b4436`。圖表與成員色維持大地色調，不使用霓虹色。
- `.glass-card` 不使用 `backdrop-blur`（長清單會拖慢捲動）；陰影用輕量、靜態的值。
- Mobile-first（`md:`、`lg:`），觸控目標至少 44px；容器與彈窗保留足夠內邊距，`input` 不使用緊貼的窄框。

**共用元件（`src/components/ui/`）**：`Button`、`IconButton`（必填 `aria-label`）、`Chip`、`SearchInput`、`SelectCheckbox`、`BatchToolbar`、`EmptyState`、`PageShell`／`PageHeader`、`LoadingGate`。新增畫面先找可覆用的元件，不要每頁手刻按鈕、篩選膠囊或空狀態。載入畫面優先使用 `CapybaraLoader`（經 `LoadingGate`）。

**手機版面**
- 以 CSS 斷點（`max-md:`／`md:`）切換手機與桌面，不用 JS 判斷寬度，避免首次載入閃過桌面版。
- 手機導覽列顯示頁名，`PageHeader` 的標題在手機只留給螢幕閱讀器；篩選膠囊用 `ChipRow` 單行滑動；統計圖表用 `MobileFold` 預設收合。
- 清單每列的編輯／刪除在手機收進 `ActionSheet`（點整列開啟），桌面維持圖示按鈕。
- hover 樣式只在支援滑鼠的裝置生效（`tailwind.config.ts` 的 `hoverOnlyWhenSupported`），手機的按壓回饋用 `active:`。

**樣式寫法**：Tailwind 優先，用 `clsx` 組合條件 class；只過渡需要的屬性（`transition-colors` 等），不使用 `transition-all`；不新增元件專屬 CSS 檔（`CapybaraLoader.module.css` 為既有例外）。

**動畫（`motion`）**
- 時長、easing 與 variants 集中在 `src/lib/motion.ts`（`EASE_OUT`、`DURATION`、`fadeUp`、`popIn`、`collapse`、`listItem`、`crossFade`、`slideX(distance)`、`HOVER_LIFT`），元件內不自訂。CSS 過渡用 Tailwind 的 `duration-fast`／`duration-base`／`duration-slow`（對應 `DURATION`）搭配 `ease-out-expo`，不使用 `duration-200` 等其他刻度。
- 常見狀態變化先用共用動效元件：條件欄位或面板 `Collapsible`（`<Collapsible>{cond && …}</Collapsible>`）、同位置內容替換（空狀態↔清單、按鈕文字）`FadeSwap`、金額與計數 `AnimatedNumber`（`format` 需為模組層級函式）、等寬分段切換 `SegmentedToggle`。
- 使用 `m.*`（LazyMotion strict）；`MotionProvider` 以 `reducedMotion="user"` 處理減少動態效果，`globals.css` 另有 CSS 動畫的全域兜底。
- 需要離場動畫的元件，由呼叫端用 `AnimatePresence` 包住條件渲染；`Modal` 只負責自身進出場，離場期間會忽略鍵盤與點擊。
- 路由切換只做進場（`src/app/template.tsx`），使用 CSS 動畫 `animate-fade-up`，不用 `m.*`（會把 `opacity: 0` 寫進靜態 HTML，JS 載完前整頁空白）；App Router 無法穩定做離場；載入 → 內容使用 `LoadingGate`。
- 列表進出場使用 `AnimatePresence initial={false}`，避免首次載入整排播放。

**無障礙**：純圖示按鈕要有 `aria-label`；切換按鈕用 `aria-pressed`；批次選取的卡片用 `role="checkbox"` 與 `aria-checked`；Modal 要有 `role="dialog"`、`aria-modal`、ESC 關閉與焦點管理；頁面要有一個 `<h1>`（可視覺隱藏），整站只有 layout 的一個 `<main>`。

## 彈窗與表單注意事項

- 所有模態視窗使用 `src/components/Modal.tsx`，沿用 `useModalViewport` 與 `useImmersiveMode`；手機除了 `compact`（確認對話框）置中，其餘尺寸都是底部抽屜，可拖曳標題列（`useSheetDrag`）或按 Android 返回鍵（`useBackToClose`）關閉；手機先聚焦容器，避免開啟即叫出鍵盤。
- 彈窗操作列必須放在同一個 `<form>` 內並使用 `type="submit"`，否則會繞過原生必填驗證。
- 主表單內的自訂分類／子分類有各自的儲存範圍：子分類名稱按 Enter 必須阻止外層表單送出，中文輸入法組字中（`isComposing`）不得誤觸發。
- 食材反推不可把份數四捨五入後儲存（1 份／1000g 反推 1g 應保留 0.001 份）；儲存前檢查正數與有限值，無效輸入時不得保留舊結果或允許另存、匯出。
- 收入分類選單的值直接提交，不被固定字串覆蓋；舊紀錄的既有分類編輯時仍要能顯示。
- 購買紀錄表單：分類不預選；人民幣與記憶體／儲存空間只在分類為「手機」時出現，但已填的人民幣金額切換分類後仍要顯示，不可默默清掉。以手機一個畫面填完為準：短欄位並排；桌面左欄選分類、右欄分組填寫，多出的高度只給備註，不要放大全部欄位；欄位用 `FieldTile`（標籤在框內）、選單用自訂的 `Select`／`PurchaseSelectField`，不要改回原生 `<select>`、整排按鈕或把常用欄位收合。
- 食譜表單與換算彈窗：同一套欄位元件，桌面兩欄（內容、食材面板），食材多時只在面板內捲動；食材一項一行，填寫中的數量保留字串，送出才轉數字，否則打不出「0.05」。溫度與時間各自選填，沒填的存 `null`，顯示一律用 `formatCookingTime`。
- 帳目表單與行程表單同一套版面，共用 `CategoryPicker`、`PickerTrigger`、`PickerStage`、`CalendarPanel`，調整時兩邊一起看。
- 行程表單：桌面三欄（分類、內容、選擇面板），月曆、時間滾輪與子分類設定共用右欄同一格輪流顯示，切換時彈窗高度不變；手機收合，點了欄位才在該欄位下方展開。欄位（`PickerTrigger`、`TimeRangePicker`）與面板（`CalendarPanel`、`TimePanel`）分開，不要再把面板塞回欄位元件。
- `useSharedCollection` 讀快取時不經過 `deserialize`，資料型別增減欄位時要升級該集合的 `cachePrefix` 版本，並在 `localCache.ts` 登記舊鍵。
- `Add*Modal`、`PurchaseModal` 的測試（`tests/modalForms.test.mjs`、`tests/addDateModal.test.mjs`）以固定模組清單模擬依賴，這些檔案不要新增未列在測試模擬清單中的 import，否則會出現 `Unexpected import`；需要新依賴時同步在 `modalForms.test.mjs` 的 `modules` 加上模擬（動效元件以字串型別模擬即可）。

## 開發環境注意事項

- 遇到 `Failed to write app endpoint` 先讀 panic log 的 `Caused by`，不要僅憑回報連結中的版本字串就重裝套件。`next.config.ts` 以 `turbopack.root: __dirname` 固定模組解析邊界。
- 設定修改後若反覆重載，先停止此專案的開發程序、清除 `.next/dev` 快取再重啟；不要同時啟動兩個程序共用快取，也不要停止其他專案的 Node 程序。

## CI 與版本流程

- `.github/workflows/deploy.yml` 在 `main` 推送後建置 `out/` 並部署 GitHub Pages（Node.js 20，Firebase 公開設定由 GitHub Secrets 注入）。
- `.github/workflows/release.yml` 在部署成功後執行 `scripts/publish-release.mjs`，依開發日誌建立 GitHub Release；沒有新版本就直接結束，可重複執行。改 `deploy.yml` 的 `name` 時要同步更新它的 `workflow_run`。

## 開發日誌

- 日誌、`package.json` 版本號、GitHub Release 一律以 `src/data/changelog.json` 為準；此檔由 `npm run changelog` 產生，不手動編輯，也不手動改版本號或建立 Release。
- 流程：產品 commit → `npm run changelog` → 確認印出的最新版本併得對不對 → 以 `docs(changelog): 更新開發日誌` 提交日誌與 `package.json`、`package-lock.json` → push。漏掉中間步驟就不會發版。
- 產品 commit 一定要寫 scope，同一天同一塊功能才會併成一版；scope 與功能的對照在 `scripts/update-changelog.mjs` 的 `AREAS`，新增功能時補進去。
- 條列寫成 `- [新增] 重點：說明`，標記有 `[新增]`、`[改善]`、`[修正]`、`[維護]`（不列入日誌），用家人看得懂的話描述畫面上的變化。
- 歸版或文案要調整時，在 `scripts/changelog-notes.json` 以短 hash 覆寫（`level`、`title`、`items`、`skip`、`merge`、`cardTitle`），不改寫 commit 歷史。產品 commit 若被 amend 或 rebase，要重跑 `npm run changelog`。
- `feat` 一律升小版本（併進同一張卡片時也是），其他類型升修補版本；很小的 `feat` 不想升小版本時，在 notes 設 `"level": "patch"`。主要版本留給網站定位或整體改版的分水嶺（v1.0.0 家庭帳本與大地色系、v2.0.0 更名 Family Hub），由使用者決定，在 notes 設 `"level": "major"`。
- v2.8.0（含）以前固定在 `scripts/changelog-history.json`，發布時一律視為已發布；`until` 之後的 commit 才由腳本歸版。
- `src/data/changelog.json` 只由 `/changelog` 頁匯入，不要在 Navbar 等全站元件引用，否則每頁都會多載整份日誌。

## Git Commit

- 使用 Conventional Commits：`type(scope): 簡短中文描述`，類型為 `feat`、`fix`、`docs`、`refactor`、`style`、`test`、`chore`，內文用條列說明重點。
- 不要在 commit 訊息加入 Claude 的 `Co-Authored-By` 署名（GitHub 會顯示為參與人）。
