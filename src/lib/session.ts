import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { readSessionProfile, type SessionProfile } from '@/lib/sessionProfile';

/**
 * 畫面判斷用：已登入，或 Auth 還在確認但這台裝置上次有登入。
 * 登出或登入過期時 Login 會清掉紀錄，所以不會一直誤判成已登入。
 */
export function hasSession(): boolean {
  return Boolean(auth.currentUser) || readSessionProfile() !== null;
}

/**
 * 訂閱登入狀態，分兩階段通知：
 * 1. onRemembered：Auth 還沒確認時，立刻回報這台裝置上次登入的帳號（沒有就不呼叫）。
 * 2. onConfirmed：Auth 確認後的正式結果，之後登入、登出也會再通知。
 */
export function watchSession(
  onRemembered: (profile: SessionProfile) => void,
  onConfirmed: (user: User | null) => void,
): () => void {
  const remembered = auth.currentUser ? null : readSessionProfile();
  if (remembered) onRemembered(remembered);
  return onAuthStateChanged(auth, onConfirmed);
}

/** 寫入前用：Auth 還在確認時先等它，避免快取畫面上的操作被誤判成未登入 */
export async function ensureSignedIn(): Promise<boolean> {
  if (auth.currentUser) return true;
  if (!hasSession()) return false;
  await auth.authStateReady();
  return Boolean(auth.currentUser);
}
