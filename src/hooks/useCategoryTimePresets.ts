'use client';

import { useState, useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import toast from 'react-hot-toast';
import { auth } from '@/lib/firebase';
import { loadFirestore, withFirestore } from '@/lib/firestore';
import { ensureSignedIn } from '@/lib/session';
import { readSessionProfile } from '@/lib/sessionProfile';
import { writeLocalCache } from '@/lib/localCache';
import { CategoryTimePreset, CategoryTimePresets, SubCategoryPreset } from '@/types';

type SubCategoryEntry = { name: string } & SubCategoryPreset;
const SETTINGS_PATH = ['settings', 'category_presets'] as const;

function migrateAllPresets(raw: CategoryTimePresets): CategoryTimePresets {
  return Object.fromEntries(Object.entries(raw).map(([category, preset]) => {
    const subCategories = preset.subCategories;
    if (!subCategories || Array.isArray(subCategories)) return [category, preset];
    // 舊版以物件儲存子分類，讀取後統一為陣列。
    const entries = subCategories as unknown as Record<string, SubCategoryPreset>;
    return [category, { ...preset, subCategories: Object.entries(entries).map(([name, sub]) => ({ name, ...sub })) }];
  }));
}

function loadCachedPresets(): CategoryTimePresets {
  // 表單在 Auth 確認前就可能打開，先用上次登入帳號的設定帶入預設時間
  const uid = auth.currentUser?.uid ?? readSessionProfile()?.uid;
  if (!uid || typeof window === 'undefined') return {};
  try {
    const cached = localStorage.getItem('category_time_presets_v2_' + uid) ?? localStorage.getItem('category_time_presets_cache');
    return cached ? migrateAllPresets(JSON.parse(cached) as CategoryTimePresets) : {};
  } catch (error) {
    console.error('讀取分類時間快取失敗：', error);
    return {};
  }
}

export function useCategoryTimePresets() {
  const [presets, setPresets] = useState<CategoryTimePresets>(loadCachedPresets);

  useEffect(() => {
    let stopSnapshot: (() => void) | undefined;
    let generation = 0;
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      stopSnapshot?.();
      const currentGeneration = ++generation;
      if (!user) { setPresets({}); return; }
      setPresets(loadCachedPresets());
      const cacheKey = 'category_time_presets_v2_' + user.uid;
      try {
        const cached = localStorage.getItem(cacheKey);
        if (cached) setPresets(migrateAllPresets(JSON.parse(cached) as CategoryTimePresets));
      } catch (error) {
        console.error('讀取分類時間快取失敗：', error);
      }

      const isCurrent = () => generation === currentGeneration && auth.currentUser?.uid === user.uid;
      const handleError = (error: unknown) => {
        if (!isCurrent()) return;
        console.error('分類時間同步失敗：', error);
        toast.error('分類時間同步失敗，目前保留已載入設定');
      };
      withFirestore(({ db, doc, onSnapshot }) => {
        if (!isCurrent()) return;
        stopSnapshot = onSnapshot(doc(db, ...SETTINGS_PATH), { includeMetadataChanges: true }, (snapshot) => {
          if (!isCurrent() || snapshot.metadata.hasPendingWrites || snapshot.metadata.fromCache) return;
          const remote = migrateAllPresets((snapshot.data()?.presets ?? {}) as CategoryTimePresets);
          setPresets(remote);
          writeLocalCache(cacheKey, remote);
        }, handleError);
      }, handleError, true);
    });
    return () => {
      generation += 1;
      unsubscribeAuth();
      stopSnapshot?.();
    };
  }, []);

  async function persistCategory(category: string, update: (preset: CategoryTimePreset) => CategoryTimePreset): Promise<boolean> {
    if (!(await ensureSignedIn())) { toast.error('請先登入才能儲存分類時間'); return false; }
    try {
      const { db, doc, runTransaction } = await loadFirestore();
      await runTransaction(db, async (transaction) => {
        const ref = doc(db, ...SETTINGS_PATH);
        const snapshot = await transaction.get(ref);
        const current = migrateAllPresets((snapshot.data()?.presets ?? {}) as CategoryTimePresets);
        // 只修改這個分類，並以交易保留其他家人同時更新的設定。
        transaction.set(ref, { presets: { [category]: update(current[category] ?? {}) } }, { merge: true });
      });
      return true;
    } catch (error) {
      console.error('儲存分類時間失敗：', error);
      toast.error('分類時間儲存失敗，請重試');
      return false;
    }
  }

  function getDefaultTime(category: string): { startTime?: string; endTime?: string } {
    const preset = presets[category];
    return { startTime: preset?.defaultStartTime, endTime: preset?.defaultEndTime };
  }

  async function saveDefaultTime(category: string, startTime: string, endTime?: string) {
    return persistCategory(category, preset => ({ ...preset, defaultStartTime: startTime, defaultEndTime: endTime ?? '' }));
  }

  function getSubCategories(category: string): SubCategoryEntry[] {
    return presets[category]?.subCategories ?? [];
  }

  async function saveSubCategory(category: string, subName: string, startTime: string, endTime?: string) {
    const name = subName.trim();
    if (!name || !startTime) return false;
    return persistCategory(category, preset => {
      const existing = preset.subCategories ?? [];
      const entry: SubCategoryEntry = { name, startTime, ...(endTime ? { endTime } : {}) };
      return { ...preset, subCategories: existing.some(sub => sub.name === name)
        ? existing.map(sub => sub.name === name ? entry : sub)
        : [...existing, entry] };
    });
  }

  async function deleteSubCategory(category: string, subName: string) {
    return persistCategory(category, preset => ({ ...preset, subCategories: (preset.subCategories ?? []).filter(sub => sub.name !== subName) }));
  }

  return { getDefaultTime, saveDefaultTime, getSubCategories, saveSubCategory, deleteSubCategory };
}
