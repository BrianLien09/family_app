import { useEffect } from 'react';

const immersiveOwners = new Set<symbol>();
let previousOverflow = '';

export function useImmersiveMode(enable: boolean) {
  useEffect(() => {
    if (!enable) return;
    const owner = Symbol('immersive');
    if (immersiveOwners.size === 0) {
      previousOverflow = document.body.style.overflow;
      // 桌面捲軸有寬度，鎖定後消失會讓整頁往右移；先量好寬度，交給 globals.css 補回去（手機量到的是 0）
      const scrollbarGap = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
      document.documentElement.style.setProperty('--scrollbar-gap', `${scrollbarGap}px`);
      document.body.style.overflow = 'hidden';
      document.body.dataset.immersive = 'true';
    }
    immersiveOwners.add(owner);

    return () => {
      immersiveOwners.delete(owner);
      // 多個沉浸視窗共用鎖定，最後一個關閉後才還原頁面。
      if (immersiveOwners.size === 0) {
        document.body.style.overflow = previousOverflow;
        document.documentElement.style.removeProperty('--scrollbar-gap');
        delete document.body.dataset.immersive;
      }
    };
  }, [enable]);
}
