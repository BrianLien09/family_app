import { getFirestore } from 'firebase/firestore';
import { app } from '@/lib/firebase';

// 只由 firestore.ts 動態載入；其他檔案直接 import 會把整包 Firestore 拉回初始載入
export const db = getFirestore(app);

export {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
