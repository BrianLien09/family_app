# Family Hub

<p align="center">
  <img src="./assets/readme/hero.svg" width="100%" alt="Family Hub：整合行事曆、食譜、家庭帳本與購買紀錄的家庭共用工具" />
</p>

> 一個為家庭日常設計的網頁工具：把行程、食譜比例、收支與重要購買放在同一個可共用的空間。

## 四個日常工具

| 工具 | 適合處理的事 | 主要能力 |
| --- | --- | --- |
| 📅 智慧行事曆 | 安排行程、輪班與繳費 | 分類、搜尋、倒數提醒、批次操作、寬版月曆與 PNG 複製／下載 |
| 🍳 食譜轉換神器 | 依現有食材或人數調整食譜 | 份量／食材雙模式換算、烹飪時間、PDF 匯出、搜尋與批次操作 |
| 💸 家庭帳本 | 記錄個人及共同收支 | 成員篩選、收入／支出紀錄、分類與成員占比圖表、編輯及復原 |
| 🛒 家庭購買紀錄 | 追蹤家庭重要添購 | 購買時間軸、分類統計、規格尺寸與保固到期提示 |

## 月曆展開與圖片分享

在「總覽」的月曆右上角點選展開圖示，側欄會順滑收合，月曆延伸至頁面寬度，顯示行程標題與時間。可繼續向下捲動；手機可左右滑動查看日期。點選收合圖示或按 `Esc` 返回原本的版面，保留目前月份與選取日期。系統設定減少動態效果時，會停用展開過渡。

| 操作 | 結果 |
| --- | --- |
| **複製圖片** | 將目前月份產生為 PNG，複製後可貼入支援圖片的聊天或文件。 |
| **下載圖示** | 儲存為 `月曆-YYYY-MM.png`，方便傳送或留存。 |

圖片沿用分類配色，完整列出月曆日期格內的行程標題與時間，不受畫面捲動位置或格內顯示數量限制。標題保留粗體、縮小上方留白，並依可用寬度調整字級，讓「百頁助教班（半天）」等一般標題維持單行；過長標題仍完整換行，右括號不會單獨落在下一行。

匯出沿用目前的搜尋、分類與日期區間篩選，分享前請先確認篩選結果。圖片在瀏覽器內產生；若瀏覽器不支援圖片剪貼簿或拒絕複製，會改為下載 PNG，並以浮動提醒告知結果。

## 為什麼放在一起？

家庭生活不是四套彼此孤立的資料。這個專案把經常需要一起查看、一起更新的資訊整理成一致的操作方式：登入後同步資料、先從本機快取快速開啟，再視需要在手機或桌面安裝成 PWA。

<p align="center">
  <img src="./assets/readme/workflow.svg" width="100%" alt="Google 登入、四項家庭工具、Firestore 與 LocalStorage 同步及 PWA 使用流程" />
</p>

## 使用方式

1. 使用 Google 帳號登入。
2. 從導覽列進入「總覽」、「食譜神器」、「家庭帳本」或「家庭購買紀錄」。
3. 新增資料後，對應的自訂 Hook 會處理 Firestore 同步與本機快取。

### 快速操作提示

- 行事曆可用關鍵字、分類與日期區間縮小結果；近期與過往行程可快速預覽。
- 「冥夜小助手」旁的外部連結圖示表示會在新分頁開啟；頂部導覽列已移除音樂入口。
- 食譜可從基準份數調整，或輸入手邊食材量反推其他食材；計算結果可匯出 PDF。
- 帳本可在全體或指定成員檢視下切換，圖表會依目前篩選範圍呈現。
- 購買紀錄依日期排列，支援家具、寢具、家電等分類與自訂分類，可選填規格／尺寸、數量、保固到期日、平台與備註；分類為手機時另有記憶體、儲存空間與人民幣價格。購買人預設為孔呆；金額為整筆總額，台幣與人民幣分開呈現及合計，不自動換匯。
- 購買紀錄存於 Firestore `purchases`，自訂分類存於 `purchaseCategories`，沿用家庭共用資料模式。部署前須確認現有 Firestore Rules 允許家庭帳號存取這兩個集合；專案尚未納入 Rules 設定檔。

## 資料與體驗設計

- **Firebase Auth + Firestore**：以 Google 登入識別使用者，並儲存行程、食譜、帳本及購買資料。
- **LocalStorage 快取**：先還原已讀資料，降低重新開啟時的等待感；同步失敗時保留可見資料並提供提示。
- **樂觀更新與復原**：刪除等常用操作先反映在畫面上，部分列表操作提供 5 秒復原。
- **Woven & Weft 介面**：使用暖米、燕麥白、鐵鏽紅與石板藍，搭配虛線縫線與紙卡質感。
- **PWA**：可安裝到主畫面；Service Worker 快取靜態資源與已載入資料的瀏覽情境。

## 開發日誌與版本管理

網站的「開發日誌」頁（導覽列右側圖示）列出每一版改了什麼。日誌、`package.json` 版本號與 GitHub Release 都由同一份資料產生：

1. 以 Conventional Commit 提交，內文條列寫成 `- [新增] 重點：說明`（另有 `[改善]`、`[修正]`；`[維護]` 不列入日誌）。
2. 執行 `npm run changelog`，更新 `src/data/changelog.json` 並同步版本號，再以 `docs(changelog): 更新開發日誌` 提交。
3. 推送到 `main`。網站部署成功後，會依日誌自動建立 `vX.Y.Z` GitHub Release；一次推送多個版本時合併成一則。

有條列說明的 `feat` 升次版，其餘升修訂版，`!` 或 `BREAKING CHANGE` 升主版；同一天、同一塊功能會併成一版。推送前可用 `npm run release:preview` 預覽發布內容（需登入 GitHub CLI）。v0.4.0 以前的內容固定在 `scripts/changelog-history.json`。

## 技術架構

```text
src/
├── app/                    # App Router：總覽、食譜、帳本、購買紀錄頁面
├── components/             # 共用導覽、對話框、載入與各工具元件
├── hooks/                  # Firebase CRUD、快取與沉浸式體驗
├── lib/                    # Firebase 初始化、日期與購買紀錄工具
└── types/                  # 共用 TypeScript 型別
```

| 類別 | 使用技術 |
| --- | --- |
| 前端 | Next.js 16、React 19、TypeScript、Tailwind CSS |
| 資料 | Firebase Auth、Cloud Firestore、LocalStorage |
| 視覺化／匯出 | Recharts、Canvas（月曆 PNG）、Clipboard API、jsPDF、html2canvas（食譜） |
| PWA | `@ducanh2912/next-pwa` |
| 部署 | GitHub Pages（靜態匯出） |

## 本機開發

### 1. 安裝依賴

```bash
npm install
```

### 2. 設定 Firebase 環境變數

在專案根目錄建立 `.env.local`：

```env
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
```

### 3. 啟動開發伺服器

```bash
npm run dev
```

開啟 [本機預覽](http://localhost:3000/family_app)；開發伺服器使用 Webpack。開發模式會停用 PWA；請以 production build 驗證 Service Worker 行為。

## 建置與部署

```bash
# 靜態匯出至 out/，以 Webpack 建置 PWA
npm run build

# 本機以 gh-pages 發佈 out/
npm run deploy
```

專案的 GitHub Actions 會在 `main` 分支推送後執行 `npm ci`、注入 Firebase Secrets、建置並部署至 GitHub Pages。靜態部署路徑由 `next.config.ts` 的 `basePath: '/family_app'` 設定。

## 專案腳本

| 指令 | 用途 |
| --- | --- |
| `npm run dev` | 啟動本機開發伺服器 |
| `npm run lint` | 執行 ESLint |
| `npm run build` | 靜態建置並產出 `out/` |
| `npm run deploy` | 建置後發佈 `out/` 到 gh-pages |

## 相關提醒

- Firebase 設定值與 GitHub Actions Secrets 不會提交到儲存庫。
- `public/sw.js` 與 `public/workbox-*.js` 由 PWA 建置流程產生，無須手動編輯。
## 每日行程 LINE 提醒

LINE 提醒不在這個儲存庫裡。它是個人通知中樞 **notify-hub**（Cloudflare Worker，位於 `02_Tools/notify-hub`）的 `family-line` 任務，和其他專案的通知共用同一個 Cron。

- **時間**：每天台灣時間 22:00。週一至週六提醒隔日行程，週日改發下週總覽。
- **內容**：以 Firestore REST 讀取 `schedules`。沒有行程也會發送，並附上隨機小叮嚀（清單在 notify-hub 的 `src/jobs/family-line/messages.ts` 的 `TIPS`）。
- **憑證**：存放於 notify-hub 的 Cloudflare Secrets，名稱都加上 `FAMILY_` 前綴（`FAMILY_FIREBASE_SERVICE_ACCOUNT`、`FAMILY_LINE_CHANNEL_ACCESS_TOKEN`、`FAMILY_LINE_USER_ID`），不放在儲存庫。
- **失敗通知**：任務失敗會寫進 Workers Logs；若 notify-hub 有設定警報頻道，也會發送到 Discord。

要修改訊息格式、排程或憑證，請到 notify-hub 操作，部署與 secret 設定方式見該專案的 README。手動測試（會立即推播）：

```bash
curl -X POST -H "Authorization: Bearer <TRIGGER_SECRET>" "https://notify-hub.<子網域>.workers.dev/run?mode=daily&job=family-line"
```

`mode` 可為 `daily` 或 `weekly`。

## 歷史更新

以下依專案 Git 提交紀錄整理，將相近的功能與修正合併呈現。

- **2026 年 10 月｜家庭同步與重要購買**：加入家庭資料即時同步並改善表單儲存；月曆可展開檢視、複製或下載圖片；以家庭購買紀錄取代庫存與補貨管理。
- **2026 年 9 月至 8 月｜提醒與日常操作**：調整每日行程提醒內容、優先順序與排程，修正近期行程時間顯示和分類配色；統一載入及確認互動，並推出庫存與補貨管理。
- **2026 年 7 月至 6 月｜家庭帳本與介面整理**：新增家庭帳本及圖表；建立織物質感大地色系介面與新版 App 圖示；加入行程子分類時間預設，並改善日期處理、日曆效能和手機版操作。
- **2026 年 4 月至 2 月｜月曆與食譜擴充**：食譜支援烹飪時間；月曆加入拖曳複製及批次新增，並調整登入入口與導覽列操作。
- **2026 年 1 月｜建立家庭工具核心**：完成行程管理、月曆與近期行程、食譜調整與編輯、搜尋及批次操作；加入 Firebase 登入、資料快取、每日 LINE 行程通知、PDF 匯出與 PWA 安裝支援。

## 授權

此專案目前標示為私人專案（`private: true`）。

---

Created by **Brian** · 2026
