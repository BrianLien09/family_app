import { writeLocalCache } from '@/lib/localCache';

/**
 * 記住「這台裝置上次登入的是誰」。
 * 為什麼需要：Firebase Auth 開機時要連網確認身分，等它回來才讀快取的話，
 * 有快取也快不起來。先記下 UID，就能在確認前把本機資料畫出來。
 * 這只決定先顯示哪一份本機快取，不代表已授權；雲端讀寫仍以 Firebase Auth 為準。
 */
export interface SessionProfile {
  uid: string;
  displayName: string | null;
  photoURL: string | null;
}

const PROFILE_KEY = 'family_session_profile_v1';

function isSessionProfile(value: unknown): value is SessionProfile {
  return typeof value === 'object' && value !== null
    && 'uid' in value && typeof value.uid === 'string' && value.uid !== '';
}

export function readSessionProfile(): SessionProfile | null {
  if (typeof window === 'undefined') return null;
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(PROFILE_KEY) ?? 'null');
    return isSessionProfile(parsed) ? parsed : null;
  } catch {
    // 讀不到就當作沒登入過，走原本等待 Auth 的流程
    return null;
  }
}

export function writeSessionProfile({ uid, displayName, photoURL }: SessionProfile) {
  writeLocalCache(PROFILE_KEY, { uid, displayName, photoURL });
}

export function clearSessionProfile() {
  try {
    localStorage.removeItem(PROFILE_KEY);
  } catch (error) {
    console.warn('清除登入紀錄失敗：', error);
  }
}
