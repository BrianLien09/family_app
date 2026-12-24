/**
 * Firestore 延後載入。
 * 為什麼：Firestore SDK 是初始 JS 裡最大的一塊，但畫面與本機快取都用不到它，
 * 拆出去後首屏可以先能看、能點，同步在背景接上。
 */
type FirestoreApi = typeof import('@/lib/firestoreApi');

let loadedApi: FirestoreApi | undefined;
let pendingLoad: Promise<FirestoreApi> | undefined;

export function loadFirestore(): Promise<FirestoreApi> {
  pendingLoad ??= import('@/lib/firestoreApi').then(
    (api) => {
      loadedApi = api;
      return api;
    },
    (error: unknown) => {
      // 斷線造成的失敗不能記住，否則恢復連線後也無法重試
      pendingLoad = undefined;
      throw error;
    },
  );
  return pendingLoad;
}

// 涵蓋載入畫面淡出（0.15 秒）與內容淡入（0.25 秒），再留一點首次繪製的時間
const FIRST_PAINT_GRACE_MS = 600;
const IDLE_TIMEOUT_MS = 1500;

/** 等首屏轉場播完、瀏覽器有空檔；Safari 沒有 requestIdleCallback 時只等固定時間 */
function waitForFirstPaint(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(() => {
      if (typeof requestIdleCallback === 'function') requestIdleCallback(() => resolve(), { timeout: IDLE_TIMEOUT_MS });
      else resolve();
    }, FIRST_PAINT_GRACE_MS);
  });
}

/**
 * 已載入就同步執行，切換頁面時不會多等一輪；還沒載入則載完再執行。
 * hasCache：畫面已有快取可看時，把 SDK 的解析往後挪，避免和首屏搶主執行緒。
 */
export function withFirestore(
  run: (api: FirestoreApi) => void,
  onError: (error: unknown) => void,
  hasCache = false,
) {
  if (loadedApi) {
    run(loadedApi);
    return;
  }
  const ready = hasCache ? waitForFirstPaint().then(loadFirestore) : loadFirestore();
  ready.then(run).catch(onError);
}
