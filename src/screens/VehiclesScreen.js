import React, { useEffect, useState, useLayoutEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Image,
  TouchableOpacity,
} from 'react-native';
import { collection, onSnapshot } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';
import { db } from '../config/firebase';
import {
  KEYS,
  loadLocalCollection,
  saveLocalCollection,
} from '../services/localStore';

export default function VehiclesScreen({ navigation }) {
  const [vehicles, setVehicles] = useState([]);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          onPress={() => navigation.navigate('AddVehicle')}
          style={{ marginRight: 6 }}
        >
          <Ionicons name="add-circle" size={28} color="#1d4ed8" />
        </TouchableOpacity>
      ),
    });
  }, [navigation]);

  useEffect(() => {
    loadLocalCollection(KEYS.VEHICLES).then(setVehicles);

    const unsub = onSnapshot(
      collection(db, 'vehicles'),
      (snap) => {
        const list = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        setVehicles(list);
        saveLocalCollection(KEYS.VEHICLES, list);
      },
      (err) => console.log('Vehicles listener offline:', err.message)
    );

    return () => unsub();
  }, []);

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      {item.imageUrl ? (
        <Image source={{ uri: item.imageUrl }} style={styles.thumb} />
      ) : (
        <View style={[styles.thumb, styles.placeholder]}>
          <Ionicons name="car-sport" size={28} color="#6b7280" />
        </View>
      )}
      <View style={styles.info}>
        <Text style={styles.title}>
          {item.title} {item.modelYear ? `(${item.modelYear})` : ''}
        </Text>
        <Text style={styles.detail}>
          Engine: {item.engineNo || '-'} | Chassis: {item.chassisNo || '-'}
        </Text>
        <Text style={styles.detail}>Reg: {item.regNo || '-'}</Text>
        <View style={styles.bottomRow}>
          <Text style={styles.price}>
            Rs {Number(item.purchasePrice || 0).toLocaleString('en-PK')}
          </Text>
          <Text style={styles.status}>{(item.status || 'available').toUpperCase()}</Text>
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={vehicles}
        keyExtractor={(item, index) => item.id || String(index)}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>
              No vehicles added yet. Tap + to add a tractor or car.
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6' },
  listContent: { padding: 14, paddingBottom: 24 },
  card: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 10,
    marginBottom: 12,
    elevation: 2,
  },
  thumb: { width: 88, height: 88, borderRadius: 8 },
  placeholder: {
    backgroundColor: '#e5e7eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { flex: 1, marginLeft: 12, justifyContent: 'space-between' },
  title: { fontSize: 15, fontWeight: '700', color: '#111827' },
  detail: { fontSize: 12, color: '#4b5563' },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  price: { fontSize: 14, fontWeight: '800', color: '#15803d' },
  status: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1d4ed8',
    backgroundColor: '#dbeafe',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  empty: { alignItems: 'center', marginTop: 60, paddingHorizontal: 20 },
  emptyText: { color: '#6b7280', textAlign: 'center', fontSize: 14 },
});