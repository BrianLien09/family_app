import { useEffect, useRef } from 'react';

/** TypeScript 內建的 DOM 型別還沒收錄 CloseWatcher，只宣告用得到的部分 */
interface CloseWatcherLike {
  onclose: (() => void) | null;
  destroy: () => void;
}

type CloseWatcherWindow = Window & { CloseWatcher?: new () => CloseWatcherLike };

/**
 * 讓 Android 的返回鍵（或返回手勢）先關掉目前開著的面板，而不是直接離開頁面。
 *
 * 為什麼用 CloseWatcher 而不是塞一筆瀏覽紀錄：history.pushState 會跟 Next 的路由搶同一份紀錄，
 * 面板連開兩層或關閉後立刻換頁時很容易退錯頁。瀏覽器不支援時就維持原本的行為。
 */
export function useBackToClose(isActive: boolean, onClose: () => void): void {
  // 用 ref 記住最新的 callback，父層重繪時才不用一直重建監聽
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const { CloseWatcher } = window as CloseWatcherWindow;
    if (!isActive || !CloseWatcher) return;

    let isDisposed = false;
    let watcher: CloseWatcherLike | null = null;

    // 每個 CloseWatcher 只能用一次；儲存中的表單會拒絕關閉，所以觸發後要補一個新的
    const watch = () => {
      watcher = new CloseWatcher();
      watcher.onclose = () => {
        closeRef.current();
        setTimeout(() => {
          if (!isDisposed) watch();
        }, 0);
      };
    };
    watch();

    return () => {
      isDisposed = true;
      watcher?.destroy();
    };
  }, [isActive]);
}
