import {
  addDoc,
  collection,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { AccountingExpense } from '../types';

export function subscribeAccountingExpenses(onData: (entries: AccountingExpense[]) => void): () => void {
  const q = query(collection(db, 'accountingEntries'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => onData(snapshot.docs.map((item) => ({ ...item.data(), entryId: item.id }) as AccountingExpense)),
    () => onData([])
  );
}

export async function createAccountingExpense(params: {
  category: AccountingExpense['category'];
  description: string;
  amountUSD: number;
  reference?: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('يجب تسجيل الدخول أولاً.');
  if (!Number.isFinite(params.amountUSD) || params.amountUSD <= 0) throw new Error('قيمة المصروف غير صحيحة.');
  if (!params.description.trim()) throw new Error('أدخل وصف المصروف.');
  try {
    await addDoc(collection(db, 'accountingEntries'), {
      category: params.category,
      description: params.description.trim().slice(0, 300),
      amountUSD: Number(params.amountUSD.toFixed(2)),
      ...(params.reference?.trim() ? { reference: params.reference.trim().slice(0, 100) } : {}),
      createdByUid: user.uid,
      createdByEmail: user.email || '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'accountingEntries');
  }
}
