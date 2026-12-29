import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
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

export default function DashboardScreen({ navigation }) {
  const [vehicles, setVehicles] = useState([]);
  const [deals, setDeals] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadFromCache = useCallback(async () => {
    const [cachedVehicles, cachedDeals] = await Promise.all([
      loadLocalCollection(KEYS.VEHICLES),
      loadLocalCollection(KEYS.DEALS),
    ]);
    setVehicles(cachedVehicles);
    setDeals(cachedDeals);
  }, []);

  useEffect(() => {
    loadFromCache();

    const unsubVehicles = onSnapshot(
      collection(db, 'vehicles'),
      (snap) => {
        const list = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        setVehicles(list);
        saveLocalCollection(KEYS.VEHICLES, list);
      },
      (err) => console.log('Vehicles offline/sync:', err.message)
    );

    const unsubDeals = onSnapshot(
      collection(db, 'deals'),
      (snap) => {
        const list = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        setDeals(list);
        saveLocalCollection(KEYS.DEALS, list);
      },
      (err) => console.log('Deals offline/sync:', err.message)
    );

    return () => {
      unsubVehicles();
      unsubDeals();
    };
  }, [loadFromCache]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadFromCache();
    setRefreshing(false);
  };

  const availableVehicles = vehicles.filter((v) => v.status === 'available');
  const stockValue = availableVehicles.reduce(
    (sum, v) => sum + (Number(v.purchasePrice) || 0),
    0
  );

  const installmentDeals = deals.filter(
    (d) => d.dealType === 'installment' && Number(d.remainingAmount) > 0
  );

  const totalReceivable = installmentDeals.reduce(
    (sum, d) => sum + (Number(d.remainingAmount) || 0),
    0
  );

  const formatPKR = (amount) =>
    `Rs ${Number(amount || 0).toLocaleString('en-PK')}`;

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <View style={styles.header}>
        <Text style={styles.brandTitle}>Sabir Tractor Commission Agent</Text>
        <Text style={styles.subTitle}>Showroom & Installment Khata</Text>
      </View>

      <View style={styles.grid}>
        <View style={[styles.card, styles.cardBlue]}>
          <Ionicons name="car-sport" size={26} color="#1d4ed8" />
          <Text style={styles.cardValue}>{availableVehicles.length}</Text>
          <Text style={styles.cardLabel}>Available Stock</Text>
          <Text style={styles.cardHint}>{formatPKR(stockValue)}</Text>
        </View>

        <View style={[styles.card, styles.cardAmber]}>
          <Ionicons name="calendar" size={26} color="#b45309" />
          <Text style={styles.cardValue}>{installmentDeals.length}</Text>
          <Text style={styles.cardLabel}>On Installments</Text>
          <Text style={styles.cardHint}>Active Qist Plans</Text>
        </View>
      </View>

      <View style={[styles.wideCard, styles.cardGreen]}>
        <View style={styles.wideCardRow}>
          <View>
            <Text style={styles.wideLabel}>Total Receivable (آنے والے پیسے)</Text>
            <Text style={styles.wideValue}>{formatPKR(totalReceivable)}</Text>
          </View>
          <Ionicons name="wallet" size={32} color="#15803d" />
        </View>
      </View>

      <Text style={styles.sectionTitle}>Quick Actions</Text>
      <View style={styles.actionsRow}>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => navigation.navigate('VehiclesTab', { screen: 'AddVehicle' })}
        >
          <Ionicons name="add-circle" size={22} color="#ffffff" />
          <Text style={styles.actionText}>Add Vehicle</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionBtn, styles.actionBtnSecondary]}
          onPress={() => navigation.navigate('CustomersTab')}
        >
          <Ionicons name="people" size={22} color="#ffffff" />
          <Text style={styles.actionText}>Customers & Qist</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>Active Installment Accounts</Text>
      {installmentDeals.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>No active installment records yet.</Text>
        </View>
      ) : (
        installmentDeals.map((deal) => (
          <View key={deal.id} style={styles.listItem}>
            <View>
              <Text style={styles.itemTitle}>
                {deal.customerName || 'Customer'} - {deal.vehicleTitle || 'Vehicle'}
              </Text>
              <Text style={styles.itemSub}>
                Monthly: {formatPKR(deal.monthlyAmount)} | Paid:{' '}
                {deal.paidInstallments || 0}/{deal.totalInstallments || 12}
              </Text>
            </View>
            <Text style={styles.itemAmount}>{formatPKR(deal.remainingAmount)}</Text>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6', padding: 14 },
  header: { marginBottom: 14, paddingTop: 6 },
  brandTitle: { fontSize: 20, fontWeight: '700', color: '#111827' },
  subTitle: { fontSize: 13, color: '#4b5563', marginTop: 2 },
  grid: { flexDirection: 'row', gap: 12 },
  card: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 14,
    elevation: 2,
  },
  cardBlue: { borderLeftWidth: 4, borderLeftColor: '#1d4ed8' },
  cardAmber: { borderLeftWidth: 4, borderLeftColor: '#b45309' },
  cardGreen: { borderLeftWidth: 4, borderLeftColor: '#15803d' },
  cardValue: { fontSize: 22, fontWeight: '700', color: '#111827', marginTop: 8 },
  cardLabel: { fontSize: 13, fontWeight: '600', color: '#374151', marginTop: 2 },
  cardHint: { fontSize: 12, color: '#6b7280', marginTop: 4 },
  wideCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
    elevation: 2,
  },
  wideCardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  wideLabel: { fontSize: 13, color: '#4b5563', fontWeight: '600' },
  wideValue: { fontSize: 24, fontWeight: '800', color: '#15803d', marginTop: 4 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginTop: 18,
    marginBottom: 10,
  },
  actionsRow: { flexDirection: 'row', gap: 12 },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#1d4ed8',
    paddingVertical: 12,
    borderRadius: 10,
  },
  actionBtnSecondary: { backgroundColor: '#0f766e' },
  actionText: { color: '#ffffff', fontWeight: '700', fontSize: 14 },
  listItem: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 1,
  },
  itemTitle: { fontSize: 14, fontWeight: '700', color: '#111827' },
  itemSub: { fontSize: 12, color: '#6b7280', marginTop: 3 },
  itemAmount: { fontSize: 14, fontWeight: '700', color: '#b91c1c' },
  emptyBox: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 16,
    alignItems: 'center',
  },
  emptyText: { color: '#6b7280', fontSize: 13 },
});