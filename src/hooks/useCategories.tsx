'use client';

import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { auth } from '@/lib/firebase';
import { loadFirestore, withFirestore } from '@/lib/firestore';
import { ensureSignedIn, watchSession } from '@/lib/session';
import { writeLocalCache } from '@/lib/localCache';
import { DEFAULT_CATEGORIES } from '@/types';

const SETTINGS_PATH = ['settings', 'category_presets'] as const;

function parseCategories(value: unknown): string[] {
  return Array.isArray(value)
    ? [...new Set(value.filter((item): item is string => typeof item === 'string' && Boolean(item.trim())).map(item => item.trim()))]
    : [];
}

function readCategories(key: string): string[] {
  try {
    return parseCategories(JSON.parse(localStorage.getItem(key) ?? '[]'));
  } catch (error) {
    console.error('讀取分類快取失敗：', error);
    return [];
  }
}

function cacheCategories(uid: string, categories: string[]) {
  writeLocalCache('custom_categories_v2_' + uid, categories);
}

// 內容相同就沿用原陣列：分類一換參照，月曆配色與所有格子都會跟著重算
function keepIfSame(previous: string[], next: string[]): string[] {
  return previous.length === next.length && previous.every((item, index) => item === next[index]) ? previous : next;
}

function loadCachedCategories(uid: string | undefined): string[] {
  if (!uid || typeof window === 'undefined') return DEFAULT_CATEGORIES;
  const cached = readCategories('custom_categories_v2_' + uid);
  const legacy = readCategories('user_custom_categories');
  return [...new Set([...DEFAULT_CATEGORIES, ...cached, ...legacy])];
}

export function useCategories() {
  const [categories, setCategories] = useState<string[]>(() => loadCachedCategories(auth.currentUser?.uid));

  useEffect(() => {
    let stopSnapshot: (() => void) | undefined;
    let generation = 0;

    const unsubscribeAuth = watchSession((profile) => {
      // 與行程一起先還原，避免 Auth 確認後分類才補上，造成配色跳動
      setCategories(previous => keepIfSame(previous, loadCachedCategories(profile.uid)));
    }, (user) => {
      stopSnapshot?.();
      const currentGeneration = ++generation;
      if (!user) {
        setCategories(DEFAULT_CATEGORIES);
        return;
      }

      const marker = 'custom_categories_migrated_' + user.uid;
      let legacy: string[] = [];
      try {
        if (!localStorage.getItem(marker)) legacy = readCategories('user_custom_categories').filter(item => !DEFAULT_CATEGORIES.includes(item));
      } catch (error) {
        console.error('讀取分類移轉狀態失敗：', error);
      }
      const restored = [...new Set([...DEFAULT_CATEGORIES, ...readCategories('custom_categories_v2_' + user.uid), ...legacy])];
      setCategories(previous => keepIfSame(previous, restored));
      let migrationAttempted = false;
      let migrationComplete = legacy.length === 0;
      const isCurrent = () => generation === currentGeneration && auth.currentUser?.uid === user.uid;

      const handleError = (error: unknown) => {
        if (!isCurrent()) return;
        console.error('分類即時同步失敗：', error);
        toast.error('分類同步失敗，目前保留本機分類');
      };

      withFirestore(({ db, arrayUnion, doc, onSnapshot, setDoc }) => {
        if (!isCurrent()) return;
        const settingsRef = doc(db, ...SETTINGS_PATH);
        stopSnapshot = onSnapshot(settingsRef, { includeMetadataChanges: true }, (snapshot) => {
          if (!isCurrent() || snapshot.metadata.hasPendingWrites || snapshot.metadata.fromCache) return;
          const remote = parseCategories(snapshot.data()?.customCategories);
          const merged = [...new Set([...DEFAULT_CATEGORIES, ...remote, ...(migrationComplete ? [] : legacy)])];
          setCategories(previous => keepIfSame(previous, merged));
          cacheCategories(user.uid, merged);

          // 每個帳號只合併一次舊本機分類，避免已刪除的分類在重登入後復活。
          if (!snapshot.metadata.fromCache && !migrationAttempted) {
            migrationAttempted = true;
            const migrate = async () => {
              try {
                if (legacy.length > 0) await setDoc(settingsRef, { customCategories: arrayUnion(...legacy) }, { merge: true });
                if (isCurrent()) {
                  migrationComplete = true;
                  try {
                    localStorage.setItem(marker, 'true');
                    localStorage.removeItem('user_custom_categories');
                  } catch (error) {
                    console.error('儲存分類移轉狀態失敗：', error);
                  }
                }
              } catch (error) {
                console.error('同步舊分類失敗：', error);
                toast.error('舊分類同步失敗，請重新登入後重試');
              }
            };
            void migrate();
          }
        }, handleError);
      }, handleError, true);
    });
    return () => {
      generation += 1;
      unsubscribeAuth();
      stopSnapshot?.();
    };
  }, []);

  const addCategory = useCallback(async (name: string): Promise<boolean> => {
    const trimmed = name.trim();
    if (!(await ensureSignedIn())) { toast.error('請先登入才能修改分類'); return false; }
    if (!trimmed) { toast.error('類別名稱不可為空'); return false; }
    if (categories.includes(trimmed)) { toast.error('此類別已存在'); return false; }
    try {
      const { db, arrayUnion, doc, setDoc } = await loadFirestore();
      await setDoc(doc(db, ...SETTINGS_PATH), { customCategories: arrayUnion(trimmed) }, { merge: true });
      toast.success('已新增類別：' + trimmed);
      return true;
    } catch (error) {
      console.error('新增分類失敗：', error);
      toast.error('新增分類失敗，請重試');
      return false;
    }
  }, [categories]);

  const deleteCategory = useCallback(async (category: string): Promise<boolean> => {
    if (!(await ensureSignedIn())) { toast.error('請先登入才能修改分類'); return false; }
    if (DEFAULT_CATEGORIES.includes(category)) { toast.error('預設類別無法刪除'); return false; }
    try {
      const { db, arrayRemove, doc, setDoc } = await loadFirestore();
      await setDoc(doc(db, ...SETTINGS_PATH), { customCategories: arrayRemove(category) }, { merge: true });
      toast.success('已刪除類別：' + category);
      return true;
    } catch (error) {
      console.error('刪除分類失敗：', error);
      toast.error('刪除分類失敗，請重試');
      return false;
    }
  }, []);

  return { categories, addCategory, deleteCategory, isDefaultCategory: (category: string) => DEFAULT_CATEGORIES.includes(category) };
}
