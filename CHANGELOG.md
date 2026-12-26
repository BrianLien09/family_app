# Changelog

## [0.4.0](https://github.com/BrianLien09/family_app/compare/v0.3.1...v0.4.0) (2026-12-26)


### Features

* **purchases:** 重構購買紀錄支援各類家庭添購 ([3f22513](https://github.com/BrianLien09/family_app/commit/3f225130896e0b2c8a4413e4cebbcd909f18df22))
* **schedule:** 重新設計新增行程彈窗 ([6905646](https://github.com/BrianLien09/family_app/commit/69056464d5a43bd20a68ea77747d014ef54d3dc4))
* **ui:** 調整手機版面與底部抽屜操作 ([c730551](https://github.com/BrianLien09/family_app/commit/c7305512e78de7b107292d425ce12ec7664b4362))


### Bug Fixes

* **modal:** 修正開啟彈窗時頁面右移 ([d466805](https://github.com/BrianLien09/family_app/commit/d466805edac18708a4bce256353b59a0b1bfa450))
* **pwa:** 修正手機底部手勢列顏色 ([9b73211](https://github.com/BrianLien09/family_app/commit/9b7321135929b957997da8a8c7a5b8380588722d))

## [0.3.1](https://github.com/BrianLien09/family_app/compare/v0.3.0...v0.3.1) (2026-12-24)


### Bug Fixes

* **perf:** 修正初次開站空白並加快快取顯示 ([123012e](https://github.com/BrianLien09/family_app/commit/123012e96a653d1ba54c3880ca8195ba1dbf6654))

## [0.3.0](https://github.com/BrianLien09/family_app/compare/v0.2.1...v0.3.0) (2026-12-23)


### Features

* **nav:** 新增手機液態玻璃底部分頁列 ([49ab473](https://github.com/BrianLien09/family_app/commit/49ab473af55e17e16ac8c76770d7c5ab728b0765))
* **notify:** LINE 提醒改由 Cloudflare Worker 執行 ([70d5699](https://github.com/BrianLien09/family_app/commit/70d5699b32895eb615bc5ef6789601251b27bf7e))
* **notify:** 重構 LINE 提醒為週報與隔日兩種模板並提早啟動等待發送 ([383b7e2](https://github.com/BrianLien09/family_app/commit/383b7e2313783c4cb3ffc5cc425b3d108828f1bd))
* **purchases:** 按需展開人民幣價格並修正開發設定 ([1feecfd](https://github.com/BrianLien09/family_app/commit/1feecfdaa4232d60d58211de6756545a14043558))
* **ui:** 品牌名稱改用草寫字體並修正登入頭像載入 ([9429393](https://github.com/BrianLien09/family_app/commit/942939344a55bc04531b3b8f8234d141825c8135))
* **ui:** 專案更名為 Famly Hub 並於導覽列改用網站圖標 ([db637af](https://github.com/BrianLien09/family_app/commit/db637af7ce5a5b59542e7bd4b8e23fa8460f82ae))
* **ui:** 導入 motion 重構動畫，並抽出共用元件統一介面 ([e493020](https://github.com/BrianLien09/family_app/commit/e493020b8adad733bc41d9bf7ab49b78d036813a))
* **ui:** 強化月曆今日提示並重新設計新增行程彈窗 ([3fde360](https://github.com/BrianLien09/family_app/commit/3fde360235ad858194e21c2faf091e30c788f54c))
* **ui:** 補齊全站動效並統一動畫節奏 ([fb6a08b](https://github.com/BrianLien09/family_app/commit/fb6a08bfb747349de23acb37c08f88da639009d0))
* **ui:** 調整頁面與彈窗動效 ([6a290a0](https://github.com/BrianLien09/family_app/commit/6a290a046ebe011d7ab03ffcf3ba88426bd6a9eb))
* **ui:** 重新設計首頁版面，月曆預設滿版並直接提供圖片匯出 ([b7a7da0](https://github.com/BrianLien09/family_app/commit/b7a7da0714f79393a25fd1d6504a738e102b3096))


### Bug Fixes

* **brand:** 修正品牌名稱 Famly Hub 為 Family Hub ([d2cca40](https://github.com/BrianLien09/family_app/commit/d2cca408849cb2b4ef08d252a263935c31246d41))
* **cache:** 本機快取空間不足時改為清除舊鍵並重試 ([a6e34b4](https://github.com/BrianLien09/family_app/commit/a6e34b4bf18e18633e5528513c3d4823e30e86a9))
* **modal:** 彈窗改用合成器動畫，修正手機卡頓與桌面過快 ([24edb32](https://github.com/BrianLien09/family_app/commit/24edb320fa6f93a0117642d0cd8911572a0a243d))
* **modal:** 桌面開啟彈窗時保留導覽列 ([ced79cc](https://github.com/BrianLien09/family_app/commit/ced79ccffd2e35edea4bfde65e3aabf5a352ebc9))
* **pwa:** 開發模式解除殘留 Service Worker，避免 sw.js 反覆 404 ([42c8398](https://github.com/BrianLien09/family_app/commit/42c83983a52202c2e9769cf9ae7b84e454e989de))


### Reverts

* **notify:** 還原提醒訊息的 emoji 排版 ([729a092](https://github.com/BrianLien09/family_app/commit/729a092cfa799fdb8b40442328083f98e73aff92))

## [0.2.1](https://github.com/BrianLien09/family_app/compare/v0.2.0...v0.2.1) (2026-10-16)


### Bug Fixes

* **calendar:** 穩定手機新增行程視窗 ([f67e7e2](https://github.com/BrianLien09/family_app/commit/f67e7e22f031f6182f4b8d71cc99c4cae4578f1d))
* **purchases:** 停用編輯時標題自動聚焦 ([9afb0a2](https://github.com/BrianLien09/family_app/commit/9afb0a2c6127323b9a29d763b7ec704d49635c4c))

## [0.2.0](https://github.com/BrianLien09/family_app/compare/v0.1.0...v0.2.0) (2026-10-07)


### Features

* add restock management feature ([1c785e8](https://github.com/BrianLien09/family_app/commit/1c785e82da266db48fd51b4062d4c6a481a9e718))
* **calendar:** 優化行程分類與時間預設邏輯 ([74c3f38](https://github.com/BrianLien09/family_app/commit/74c3f384f59ccc8fb5fd4c9e8194da2733dbd1ea))
* **calendar:** 新增月曆展開與圖片分享功能 ([77c66bd](https://github.com/BrianLien09/family_app/commit/77c66bdf099221a7519d96e334b0deb66d1828dc))
* **expenses:** 新增家庭帳本功能與 Recharts 圖表整合 ([ce80f06](https://github.com/BrianLien09/family_app/commit/ce80f06dafefacf97bda221839dc5836ed0f43f7))
* **globals:** 新增 will-change 屬性以提升動畫性能，消除第一幀卡頓 ([c77cc9b](https://github.com/BrianLien09/family_app/commit/c77cc9b9522b4d9d1b91ad7210a53f06e251a567))
* **Navbar:** 優化滾動偵測邏輯，使用 rAF 節流以減少不必要的 re-render，改善性能 ([c77cc9b](https://github.com/BrianLien09/family_app/commit/c77cc9b9522b4d9d1b91ad7210a53f06e251a567))
* **purchases:** 以家庭購買紀錄取代庫存與補貨 ([69a2eda](https://github.com/BrianLien09/family_app/commit/69a2eda01ae4ea416b5121ff68df3563fdfa43bb))
* **recipes:** 實作食譜編輯功能並優化 UI 互動 ([bf761f3](https://github.com/BrianLien09/family_app/commit/bf761f3988991dd67875524e159e5693e330e080))
* **recipe:** 新增烹飪時間選填欄位 ([3bf31f7](https://github.com/BrianLien09/family_app/commit/3bf31f706d7e8dd305024a8ad9c7db31e7fc1d1c))
* **release:** 建立自動版本更新流程 ([3b18292](https://github.com/BrianLien09/family_app/commit/3b18292f22be2afc2334855f7c1056bb3b351b63))
* **restock:** 新增庫存與補貨管理 ([1fc5f86](https://github.com/BrianLien09/family_app/commit/1fc5f86b761c2e29a0827004f070078cda7f035b))
* **schedule:** 支援自訂類別與時間區段選填 ([6208476](https://github.com/BrianLien09/family_app/commit/62084765f4617614a073ec564c32c34be7a7e89e))
* **sync:** 新增家庭即時同步並修正表單儲存流程 ([8392eba](https://github.com/BrianLien09/family_app/commit/8392ebad058e1c7268042a5bac66f31975a0655f))
* **ui:** 優化 DateCard 樣式與美化統計區塊 ([f71fa29](https://github.com/BrianLien09/family_app/commit/f71fa293360619cc84cb3b58bb707136fdcb2eb7))
* **ui:** 新增水豚 Capybara Loader 全頁載入動畫 ([4fe2e91](https://github.com/BrianLien09/family_app/commit/4fe2e91dea06e95d6985127798fb3e21d2d57cc5))
* **ui:** 重新設計 App Logo 為大地色系風格 ([f1a4d06](https://github.com/BrianLien09/family_app/commit/f1a4d06cdda7c4a02e69b9040e275a7bbbb32930))
* 修改LINE通知格式2 ([30afaaf](https://github.com/BrianLien09/family_app/commit/30afaafe7b6aa9c302d3ee21921e62115c4bd625))
* 修改LINE通知格式3 ([981d8fc](https://github.com/BrianLien09/family_app/commit/981d8fc3f7e89ab377960966bc012823a06e57ab))
* 修正新增行程沒有反應的bug ([abec06e](https://github.com/BrianLien09/family_app/commit/abec06e7f5c0dee11a4a87386134bf801eceacb1))
* 優化日期處理邏輯，新增 DayCell 元件並使用 memo 以提升效能 ([c179c04](https://github.com/BrianLien09/family_app/commit/c179c041a4fb93f63fb4d8a80149af948ca54072))
* 動態適應移動端以及pc端食譜卡片的ui介面 ([1222fdb](https://github.com/BrianLien09/family_app/commit/1222fdb20c66adff2ebab70386d8587d8b0f0cf4))
* 完善食譜功能的權限檢查與使用者提示 ([183c280](https://github.com/BrianLien09/family_app/commit/183c2804670e8ca33187abf94690e7d1ad93c655))
* 實作 LocalStorage 快取機制 (Stale-While-Revalidate) ([85143b7](https://github.com/BrianLien09/family_app/commit/85143b72fcb556baf69f2af66635ac4214de6039))
* 實作主頁面、Firebase 登入功能與日期管理 hooks ([7c4dd43](https://github.com/BrianLien09/family_app/commit/7c4dd4344d7138aeeb9ccd0d522dcf753774d34d))
* 實作視覺化月曆元件並優化首頁佈局 ([c8384d6](https://github.com/BrianLien09/family_app/commit/c8384d61c0716d589a4a3bc0832b9664f6c047ba))
* 支援置中圖示生成 ([4133b7c](https://github.com/BrianLien09/family_app/commit/4133b7cbb937b90cff589ba8ce395e3703abc69a))
* 整合 PWA 漸進式網頁應用功能 ([a72cd0b](https://github.com/BrianLien09/family_app/commit/a72cd0b321667c59e4aef9dfa90d74a65655cd1e))
* 新增 PDF 匯出功能，使用 html2canvas 生成包含食譜內容的 PDF ([2b96d1b](https://github.com/BrianLien09/family_app/commit/2b96d1b47c3f25d669b432de9d73ededad258ff7))
* 新增build工作流 ([06ee5c5](https://github.com/BrianLien09/family_app/commit/06ee5c5e74ec68ef2a5eb2610d1d0a45c9b40b77))
* 新增外部連結至導航欄並優化手機版漢堡選單回應式設計 ([1999841](https://github.com/BrianLien09/family_app/commit/1999841dcc4e09e6568845088eeb995009498b5f))
* 新增子分類時間預設管理功能，整合 LocalStorage 與 Firestore 同步 ([6721002](https://github.com/BrianLien09/family_app/commit/67210029d5a1800962bbf7725f9ced7c28694cd6))
* 新增左側「最近行程」快訊卡片並優化佈局 ([ebe49af](https://github.com/BrianLien09/family_app/commit/ebe49af9e4607e71832cb8714ef54e437af94521))
* 新增批次操作、分頁與預覽卡片下拉選單功能 ([5a49890](https://github.com/BrianLien09/family_app/commit/5a49890082d9a07445a67d0c9082b28fa4c683a6))
* 新增日期管理功能，包含行程新增彈窗與卡片顯示。 ([bf1cbfc](https://github.com/BrianLien09/family_app/commit/bf1cbfc260ee2a6a1a761af71227b5865d5d6693))
* 新增月曆拖曳複製與批次新增功能 ([f21536d](https://github.com/BrianLien09/family_app/commit/f21536d890704b7a2a55995bf63df2c6a0eb4fb4))
* 新增每日行程 LINE 通知功能 (整合 Firebase) ([9cbba90](https://github.com/BrianLien09/family_app/commit/9cbba90e81438c87764f4d607b8adfc07926b1b6))
* 新增行程分類與外部連結，並優化導航欄手機版互動體驗 ([41d7de3](https://github.com/BrianLien09/family_app/commit/41d7de34fa723b4c7dd470f04996f5656b612b97))
* 新增行程功能，支持從日曆新增預設日期 ([6b501cc](https://github.com/BrianLien09/family_app/commit/6b501cccd37070d700bed1a004fcb68e0f526ba3))
* 新增進階搜尋、復原刪除與無障礙功能 ([2335c00](https://github.com/BrianLien09/family_app/commit/2335c008d696e0940df24302cc368fede51f9b99))
* 更新圖示檔案，替換為新的 icon.png 和不同尺寸的圖示 ([3dca34d](https://github.com/BrianLien09/family_app/commit/3dca34daffc5eb52098d054119c19ba4b48352f2))
* 為食譜功能實作 LocalStorage 快取機制 ([d90b93d](https://github.com/BrianLien09/family_app/commit/d90b93d01bb3fad347f2f5a85986a7e2b18e207f))
* 移除不必要的依賴與 SVG 文件以精簡專案 ([57a929a](https://github.com/BrianLien09/family_app/commit/57a929a96d1730f285d8e51f6662083107795ca4))
* 移除舊的 favicon.ico，新增 icon.png ([24c41f5](https://github.com/BrianLien09/family_app/commit/24c41f5fef0b6f74a6c0326cd0a5323d738210ca))
* 調整導航列滑動時間 ([53b48b0](https://github.com/BrianLien09/family_app/commit/53b48b061e7a07ddc67617df1ccc90d474b7f1be))
* 調整每日訊息發送時間-19:50 ([6c72d19](https://github.com/BrianLien09/family_app/commit/6c72d196bee68efd2a4cc7e2cda90ba9e5e79fde))
* 調整食譜彈出視窗的顏色 ([b324ce6](https://github.com/BrianLien09/family_app/commit/b324ce6af68490ba6297a3fb6295ed622b029d4f))


### Bug Fixes

* **calendar:** 修正日期格選取狀態的文字顏色對比 ([fcd9988](https://github.com/BrianLien09/family_app/commit/fcd998833b937d94cb2779cd5685c43ee8385559))
* **calendar:** 修正行程分類配色分配 ([f487006](https://github.com/BrianLien09/family_app/commit/f487006ecad6044a0de78099e8942f0eb8370630))
* **home:** 調整近期行程時間顯示 ([97cd04d](https://github.com/BrianLien09/family_app/commit/97cd04d464f54cb2e247d037f13168b2f6a76751))
* **notify:** 修正提醒腳本語法 ([7dc2d9e](https://github.com/BrianLien09/family_app/commit/7dc2d9ecf7ab904611a1a3ed8de19b4bf5423a45))
* **notify:** 套用行程優先提醒模板 ([77a1e43](https://github.com/BrianLien09/family_app/commit/77a1e433bf5bffe161b1e3702bba2314bf7d066c))
* **notify:** 提前每日通知排程 ([79f7f58](https://github.com/BrianLien09/family_app/commit/79f7f5863e4dbdacbacf73f18bbe3e4d2e72abdf))
* **ui:** 修復手機端排版跑版與可用性問題 ([c17f5fc](https://github.com/BrianLien09/family_app/commit/c17f5fc92e5d0ba9d1737117a2694de7bdba36ec))
* **ui:** 統一載入與確認互動 ([9eb1600](https://github.com/BrianLien09/family_app/commit/9eb16006e9eec1f48eb0a5d8ff5e6562fc0d4b9d))
* 修正 Android PWA 安裝問題 ([af627dc](https://github.com/BrianLien09/family_app/commit/af627dc048e3c8d84210042ec4eb303a07398393))
* 修正 CSS 設定導致導航欄無法自動隱藏的問題，以及整體UI優化 ([0a68737](https://github.com/BrianLien09/family_app/commit/0a687374b3089065d7e06c3371bbaf943fd805bc))
