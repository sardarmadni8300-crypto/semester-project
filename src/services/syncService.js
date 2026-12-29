import AsyncStorage from '@react-native-async-storage/async-storage';
import { collection, addDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { KEYS, loadLocalCollection } from './localStore';

export async function flushPendingOperations() {
  try {
    const queue = await loadLocalCollection(KEYS.PENDING_QUEUE);
    if (!queue || queue.length === 0) return;

    const remaining = [];

    for (const op of queue) {
      try {
        if (op.type === 'ADD_VEHICLE') {
          await addDoc(collection(db, 'vehicles'), op.payload);
        } else if (op.type === 'ADD_DEAL') {
          await addDoc(collection(db, 'deals'), op.payload);
        } else if (op.type === 'UPDATE_DEAL' && op.payload?.id) {
          if (!String(op.payload.id).startsWith('deal_')) {
            const { id, ...rest } = op.payload;
            await updateDoc(doc(db, 'deals', id), rest);
          }
        }
      } catch (err) {
        // اگر ابھی بھی نیٹ نہیں ہے تو کیو میں رکھیں
        remaining.push(op);
      }
    }

    await AsyncStorage.setItem(KEYS.PENDING_QUEUE, JSON.stringify(remaining));
  } catch (err) {
    console.log('Sync flush error:', err.message);
  }
}