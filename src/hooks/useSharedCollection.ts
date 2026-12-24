'use client';

import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { OrderByDirection } from 'firebase/firestore';
import toast from 'react-hot-toast';
import { auth } from '@/lib/firebase';
import { withFirestore } from '@/lib/firestore';
import { readLocalCache, writeLocalCache, writeSerializedCache } from '@/lib/localCache';
import { watchSession } from '@/lib/session';

interface SharedCollectionOptions<T> {
  collectionName: string;
  cachePrefix: string;
  orderField: string;
  orderDirection: OrderByDirection;
  deserialize: (id: string, data: Record<string, unknown>) => T;
}

interface CachedList<T> {
  items: T[];
  serialized: string;
}

function readCachedList<T>(key: string): CachedList<T> | null {
  const cached = readLocalCache(key);
  return cached && Array.isArray(cached.value) ? { items: cached.value as T[], serialized: cached.serialized } : null;
}

export function useSharedCollection<T>(options: SharedCollectionOptions<T>) {
  const { collectionName, cachePrefix, orderField, orderDirection, deserialize } = options;

  // 切換頁面時 Auth 已就緒，第一次 render 就帶入快取，不必再閃一次載入畫面。
  // 整頁載入時 currentUser 必為 null，內容與預先產生的 HTML 一致，不會有 hydration 落差。
  const [initialCache] = useState(() => (
    auth.currentUser ? readCachedList<T>(`${cachePrefix}${auth.currentUser.uid}`) : null
  ));
  const [data, setData] = useState<T[]>(initialCache?.items ?? []);
  const [isLoaded, setIsLoaded] = useState(initialCache !== null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [hasSyncError, setHasSyncError] = useState(false);

  const restartRef = useRef<(() => void) | null>(null);
  const confirmedDataRef = useRef<T[]>(initialCache?.items ?? []);
  const confirmedSerializedRef = useRef<string | null>(initialCache?.serialized ?? null);
  const disposedRef = useRef(false);
  const sessionRef = useRef(0);
  // 目前畫面資料屬於哪個帳號；Auth 確認前是上次登入的帳號
  const visibleUidRef = useRef<string | undefined>(auth.currentUser?.uid);
  const renderSession = sessionRef.current;
  const renderUid = visibleUidRef.current;

  const updateCache = useCallback((items: T[], uid: string | undefined) => {
    if (!uid) return;
    // 快取不可用不代表雲端儲存失敗，空間不足的處理集中在 localCache
    writeLocalCache(`${cachePrefix}${uid}`, items);
  }, [cachePrefix]);

  useEffect(() => {
    let stopSnapshot: (() => void) | undefined;
    let generation = 0;
    let hasCache = initialCache !== null;
    disposedRef.current = false;

    const stop = () => {
      generation += 1;
      stopSnapshot?.();
      stopSnapshot = undefined;
    };

    const showCache = (uid: string) => {
      const cached = readCachedList<T>(`${cachePrefix}${uid}`);
      if (!cached) return false;
      setData(cached.items);
      confirmedDataRef.current = cached.items;
      confirmedSerializedRef.current = cached.serialized;
      return true;
    };

    let shownUid = initialCache ? auth.currentUser?.uid : undefined;
    const unsubscribeAuth = watchSession((profile) => {
      // Auth 連網確認身分前，先顯示這台裝置上次登入帳號的快取
      if (!showCache(profile.uid)) return;
      shownUid = profile.uid;
      visibleUidRef.current = profile.uid;
      hasCache = true;
      setIsLoaded(true);
    }, (user) => {
      if (disposedRef.current) return;
      stop();
      restartRef.current = null;
      setIsRefreshing(false);
      setHasSyncError(false);

      // 確認後就是畫面上的帳號時保留資料，否則清空重來，避免看到別人的內容
      const wasShowingCache = shownUid !== undefined;
      const isSameAccount = user !== null && user.uid === shownUid;
      shownUid = undefined;
      visibleUidRef.current = user?.uid;
      if (!isSameAccount) {
        sessionRef.current += 1;
        setData([]);
        confirmedDataRef.current = [];
        confirmedSerializedRef.current = null;
        hasCache = false;
      }

      if (!user) {
        setIsLoaded(true);
        // 固定 id：同一頁有多個集合時只提示一次
        if (wasShowingCache) toast.error('登入已過期，請重新登入', { id: 'session-expired' });
        return;
      }
      if (!isSameAccount) {
        hasCache = showCache(user.uid);
        setIsLoaded(hasCache);
      }

      const subscribe = () => {
        stop();
        const currentGeneration = generation;
        const isCurrent = () => !disposedRef.current && currentGeneration === generation && auth.currentUser?.uid === user.uid;
        const handleError = (error: unknown) => {
          if (!isCurrent()) return;
          console.error(`${collectionName} 即時同步失敗：`, error);
          setHasSyncError(true);
          toast.error('同步失敗，目前保留已載入資料，請重新整理再試');
          setIsLoaded(true);
          setIsRefreshing(false);
        };

        withFirestore(({ db, collection, onSnapshot, orderBy, query }) => {
          // SDK 載入期間可能已登出、換帳號或離開頁面
          if (!isCurrent()) return;
          const dataQuery = query(collection(db, collectionName), orderBy(orderField, orderDirection));
          stopSnapshot = onSnapshot(dataQuery, { includeMetadataChanges: true }, (snapshot) => {
            if (!isCurrent()) return;
            // 待確認寫入由原本的樂觀更新處理，避免被當成已儲存的資料。
            if (snapshot.metadata.hasPendingWrites) return;
            const items = snapshot.docs.map((item) => deserialize(item.id, item.data()));
            if (snapshot.metadata.fromCache) {
              // Firestore 記憶體快取可能不完整，不覆蓋先前已確認的本機資料。
              if (!hasCache) {
                setData(items);
                confirmedDataRef.current = items;
                confirmedSerializedRef.current = null;
              }
              setIsLoaded(true);
              return;
            }

            // 雲端內容與已顯示的相同時沿用原本的陣列，React 就不會重畫整張月曆與清單
            const serialized = JSON.stringify(items);
            const confirmed = serialized === confirmedSerializedRef.current ? confirmedDataRef.current : items;
            hasCache = true;
            confirmedDataRef.current = confirmed;
            confirmedSerializedRef.current = serialized;
            setHasSyncError(false);
            setData(confirmed);
            writeSerializedCache(`${cachePrefix}${user.uid}`, serialized);
            setIsLoaded(true);
            setIsRefreshing(false);
          }, handleError);
        }, handleError, hasCache);
      };

      restartRef.current = subscribe;
      subscribe();
    });

    // 沒有快取可看時，SDK 與身分確認同時進行，不要一個等一個；失敗會在訂閱時處理
    if (!hasCache) withFirestore(() => {}, () => {});

    return () => {
      disposedRef.current = true;
      restartRef.current = null;
      unsubscribeAuth();
      stop();
    };
  }, [collectionName, cachePrefix, orderField, orderDirection, deserialize, initialCache]);

  const refresh = useCallback(() => {
    if (!restartRef.current) return;
    setIsRefreshing(true);
    restartRef.current();
  }, []);

  // 寫入 Promise 可能比登出或切換帳號更晚完成，舊操作不可更新新帳號的畫面與快取。
  const isCurrentSession = () => !disposedRef.current
    && sessionRef.current === renderSession
    && visibleUidRef.current === renderUid
    && (!auth.currentUser || auth.currentUser.uid === renderUid);
  const setVisibleData: Dispatch<SetStateAction<T[]>> = value => {
    if (isCurrentSession()) setData(value);
  };
  const updateVisibleCache = (items: T[]) => {
    if (isCurrentSession()) updateCache(items, renderUid);
  };
  const restoreVisibleData = () => {
    if (!isCurrentSession()) return;
    // 還原最新已確認資料，避免舊備份覆蓋其他家人剛完成的修改。
    setData(confirmedDataRef.current);
    updateCache(confirmedDataRef.current, renderUid);
  };

  return { data, setData: setVisibleData, isLoaded, isRefreshing, hasSyncError, refresh, updateCache: updateVisibleCache, restoreData: restoreVisibleData };
}
