import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { PlayerProgress } from '../types';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { buildMutableFields, getProgressFingerprint, mergeProgress } from './cloudMerge';
import { sanitizeProgress } from './gameLogic';

export { buildMutableFields, getProgressFingerprint, mergeProgress };

export async function loadCloudProgress(uid: string): Promise<PlayerProgress | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return sanitizeProgress(snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCloudProgress(
  uid: string,
  progress: PlayerProgress,
  knownExists?: boolean
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  const fields = buildMutableFields(progress);

  try {
    let exists = knownExists;
    if (exists === undefined) {
      const snap = await getDoc(ref);
      exists = snap.exists();
    }

    if (!exists) {
      await setDoc(ref, {
        ownerId: uid,
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...fields,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
