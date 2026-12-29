import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  VEHICLES: '@sabir_tractor_vehicles_v1',
  CUSTOMERS: '@sabir_tractor_customers_v1',
  DEALS: '@sabir_tractor_deals_v1',
  PENDING_QUEUE: '@sabir_tractor_pending_queue_v1',
};

export async function saveLocalCollection(key, data) {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(data));
  } catch (err) {
    console.error('Local save error:', err);
  }
}

export async function loadLocalCollection(key) {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    console.error('Local load error:', err);
    return [];
  }
}

export async function queuePendingOperation(operation) {
  try {
    const queue = await loadLocalCollection(KEYS.PENDING_QUEUE);
    queue.push({
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      ...operation,
    });
    await AsyncStorage.setItem(KEYS.PENDING_QUEUE, JSON.stringify(queue));
  } catch (err) {
    console.error('Queue error:', err);
  }
}

export { KEYS };