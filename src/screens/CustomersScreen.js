import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
} from 'react-native';
import {
  collection,
  addDoc,
  updateDoc,
  doc,
  onSnapshot,
} from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';
import { db } from '../config/firebase';
import {
  KEYS,
  loadLocalCollection,
  saveLocalCollection,
  queuePendingOperation,
} from '../services/localStore';

export default function CustomersScreen() {
  const [deals, setDeals] = useState([]);
  const [showNewModal, setShowNewModal] = useState(false);

  // نیا کسٹمر / قسط کھاتہ فارم اسٹیٹ
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [cnic, setCnic] = useState('');
  const [address, setAddress] = useState('');
  const [vehicleTitle, setVehicleTitle] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [advancePaid, setAdvancePaid] = useState('');
  const [totalInstallments, setTotalInstallments] = useState('12');
  const [monthlyAmount, setMonthlyAmount] = useState('');

  // قسط جمع کرنے کا موڈل اسٹیٹ
  const [selectedDeal, setSelectedDeal] = useState(null);
  const [payAmount, setPayAmount] = useState('');

  useEffect(() => {
    loadLocalCollection(KEYS.DEALS).then(setDeals);

    const unsub = onSnapshot(
      collection(db, 'deals'),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setDeals(list);
        saveLocalCollection(KEYS.DEALS, list);
      },
      (err) => console.log('Deals listener offline:', err.message)
    );

    return () => unsub();
  }, []);

  const resetForm = () => {
    setCustomerName('');
    setPhone('');
    setCnic('');
    setAddress('');
    setVehicleTitle('');
    setTotalAmount('');
    setAdvancePaid('');
    setTotalInstallments('12');
    setMonthlyAmount('');
  };

  const handleCreateDeal = async () => {
    if (!customerName.trim() || !vehicleTitle.trim() || !totalAmount) {
      Alert.alert(
        'Missing Details',
        'Please enter Customer Name, Vehicle/Tractor, and Total Amount.'
      );
      return;
    }

    const total = Number(totalAmount) || 0;
    const advance = Number(advancePaid) || 0;
    const remaining = Math.max(total - advance, 0);
    const months = Number(totalInstallments) || 12;
    const perMonth =
      Number(monthlyAmount) ||
      (months > 0 ? Math.round(remaining / months) : remaining);

    const newDeal = {
      id: `deal_${Date.now()}`,
      customerName: customerName.trim(),
      phone: phone.trim(),
      cnic: cnic.trim(),
      address: address.trim(),
      vehicleTitle: vehicleTitle.trim(),
      dealType: 'installment',
      totalAmount: total,
      advancePaid: advance,
      remainingAmount: remaining,
      totalInstallments: months,
      paidInstallments: 0,
      monthlyAmount: perMonth,
      payments: advance > 0 ? [{ amount: advance, note: 'Advance', date: new Date().toISOString() }] : [],
      createdAt: new Date().toISOString(),
    };

    const updated = [newDeal, ...deals];
    setDeals(updated);
    await saveLocalCollection(KEYS.DEALS, updated);

    try {
      const docRef = await addDoc(collection(db, 'deals'), newDeal);
      const synced = updated.map((item) =>
        item.id === newDeal.id ? { ...item, id: docRef.id } : item
      );
      setDeals(synced);
      await saveLocalCollection(KEYS.DEALS, synced);
    } catch (err) {
      console.log('Deal saved offline, queued:', err.message);
      await queuePendingOperation({ type: 'ADD_DEAL', payload: newDeal });
    }

    resetForm();
    setShowNewModal(false);
    Alert.alert('Saved', 'Customer installment khata created.');
  };

  const openPaymentModal = (deal) => {
    setSelectedDeal(deal);
    setPayAmount(String(deal.monthlyAmount || ''));
  };

  const handleCollectInstallment = async () => {
    if (!selectedDeal) return;
    const incoming = Number(payAmount) || 0;
    if (incoming <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid installment amount.');
      return;
    }

    const newRemaining = Math.max(
      (Number(selectedDeal.remainingAmount) || 0) - incoming,
      0
    );
    const newPaidCount = (Number(selectedDeal.paidInstallments) || 0) + 1;
    const newPaymentEntry = {
      amount: incoming,
      date: new Date().toISOString(),
      note: `Installment #${newPaidCount}`,
    };
    const nextPayments = [...(selectedDeal.payments || []), newPaymentEntry];

    const updatedDeal = {
      ...selectedDeal,
      remainingAmount: newRemaining,
      paidInstallments: newPaidCount,
      payments: nextPayments,
    };

    const updatedList = deals.map((d) =>
      d.id === selectedDeal.id ? updatedDeal : d
    );
    setDeals(updatedList);
    await saveLocalCollection(KEYS.DEALS, updatedList);

    try {
      if (!String(selectedDeal.id).startsWith('deal_')) {
        await updateDoc(doc(db, 'deals', selectedDeal.id), {
          remainingAmount: newRemaining,
          paidInstallments: newPaidCount,
          payments: nextPayments,
        });
      } else {
        await queuePendingOperation({
          type: 'UPDATE_DEAL',
          payload: updatedDeal,
        });
      }
    } catch (err) {
      console.log('Installment updated offline, queued:', err.message);
      await queuePendingOperation({
        type: 'UPDATE_DEAL',
        payload: updatedDeal,
      });
    }

    setSelectedDeal(null);
    setPayAmount('');
    Alert.alert(
      'Qist Received',
      `Received Rs ${incoming.toLocaleString('en-PK')}. Remaining: Rs ${newRemaining.toLocaleString('en-PK')}`
    );
  };

  const formatPKR = (val) => `Rs ${Number(val || 0).toLocaleString('en-PK')}`;

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.addBtn}
        onPress={() => setShowNewModal(true)}
      >
        <Ionicons name="person-add" size={20} color="#ffffff" />
        <Text style={styles.addBtnText}>New Customer / Qist Khata</Text>
      </TouchableOpacity>

      <ScrollView contentContainerStyle={styles.list}>
        {deals.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>
              No customer khata records yet. Tap above to add one.
            </Text>
          </View>
        ) : (
          deals.map((deal) => (
            <View key={deal.id} style={styles.card}>
              <View style={styles.cardTop}>
                <View>
                  <Text style={styles.name}>{deal.customerName}</Text>
                  <Text style={styles.sub}>
                    Vehicle: {deal.vehicleTitle} | Phone: {deal.phone || '-'}
                  </Text>
                  <Text style={styles.sub}>
                    CNIC: {deal.cnic || '-'} | {deal.address || ''}
                  </Text>
                </View>
              </View>

              <View style={styles.statsRow}>
                <View>
                  <Text style={styles.miniLabel}>Total</Text>
                  <Text style={styles.miniVal}>{formatPKR(deal.totalAmount)}</Text>
                </View>
                <View>
                  <Text style={styles.miniLabel}>Remaining</Text>
                  <Text style={[styles.miniVal, styles.redText]}>
                    {formatPKR(deal.remainingAmount)}
                  </Text>
                </View>
                <View>
                  <Text style={styles.miniLabel}>Qists Paid</Text>
                  <Text style={styles.miniVal}>
                    {deal.paidInstallments || 0}/{deal.totalInstallments || 12}
                  </Text>
                </View>
              </View>

              {Number(deal.remainingAmount) > 0 ? (
                <TouchableOpacity
                  style={styles.payBtn}
                  onPress={() => openPaymentModal(deal)}
                >
                  <Ionicons name="cash" size={18} color="#ffffff" />
                  <Text style={styles.payBtnText}>
                    Collect Qist ({formatPKR(deal.monthlyAmount)})
                  </Text>
                </TouchableOpacity>
              ) : (
                <View style={styles.clearedBadge}>
                  <Text style={styles.clearedText}>Account Cleared / Paid Full</Text>
                </View>
              )}
            </View>
          ))
        )}
      </ScrollView>

      {/* نیا کھاتہ بنانے کا موڈل */}
      <Modal visible={showNewModal} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <ScrollView style={styles.modalCard} contentContainerStyle={{ paddingBottom: 24 }}>
            <Text style={styles.modalTitle}>New Installment / Customer Khata</Text>

            <Text style={styles.label}>Customer Name *</Text>
            <TextInput style={styles.input} value={customerName} onChangeText={setCustomerName} placeholder="Full name" />

            <Text style={styles.label}>Mobile Number</Text>
            <TextInput style={styles.input} value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="03XX-XXXXXXX" />

            <Text style={styles.label}>CNIC Number</Text>
            <TextInput style={styles.input} value={cnic} onChangeText={setCnic} placeholder="37405-XXXXXXX-X" />

            <Text style={styles.label}>Address / Village</Text>
            <TextInput style={styles.input} value={address} onChangeText={setAddress} placeholder="City / area / chock" />

            <Text style={styles.label}>Tractor / Vehicle *</Text>
            <TextInput style={styles.input} value={vehicleTitle} onChangeText={setVehicleTitle} placeholder="e.g. Millat 480 / Alto" />

            <Text style={styles.label}>Total Deal Price (Rs) *</Text>
            <TextInput style={styles.input} value={totalAmount} onChangeText={setTotalAmount} keyboardType="numeric" placeholder="e.g. 2500000" />

            <Text style={styles.label}>Advance / Down Payment (Rs)</Text>
            <TextInput style={styles.input} value={advancePaid} onChangeText={setAdvancePaid} keyboardType="numeric" placeholder="e.g. 500000" />

            <Text style={styles.label}>Total Installments (Months)</Text>
            <TextInput style={styles.input} value={totalInstallments} onChangeText={setTotalInstallments} keyboardType="numeric" placeholder="12" />

            <Text style={styles.label}>Monthly Qist Amount (Rs) (Optional - Auto calculated)</Text>
            <TextInput style={styles.input} value={monthlyAmount} onChangeText={setMonthlyAmount} keyboardType="numeric" placeholder="Auto" />

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowNewModal(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.confirmBtn} onPress={handleCreateDeal}>
                <Text style={styles.confirmText}>Save Khata</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* قسط وصول کرنے کا موڈل */}
      <Modal visible={Boolean(selectedDeal)} animationType="fade" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.smallModal}>
            <Text style={styles.modalTitle}>Collect Installment (قسط جمع کریں)</Text>
            <Text style={styles.sub}>
              {selectedDeal?.customerName} - {selectedDeal?.vehicleTitle}
            </Text>
            <Text style={[styles.sub, { marginBottom: 10 }]}>
              Remaining: {formatPKR(selectedDeal?.remainingAmount)}
            </Text>

            <Text style={styles.label}>Amount Received (Rs)</Text>
            <TextInput
              style={styles.input}
              value={payAmount}
              onChangeText={setPayAmount}
              keyboardType="numeric"
            />

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setSelectedDeal(null)}>
                <Text style={styles.cancelText}>Close</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.confirmBtn} onPress={handleCollectInstallment}>
                <Text style={styles.confirmText}>Confirm Payment</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0f766e',
    margin: 14,
    marginBottom: 4,
    paddingVertical: 12,
    borderRadius: 10,
  },
  addBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 14 },
  list: { padding: 14, paddingBottom: 28 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    elevation: 2,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between' },
  name: { fontSize: 16, fontWeight: '800', color: '#111827' },
  sub: { fontSize: 12, color: '#4b5563', marginTop: 2 },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#f9fafb',
    padding: 10,
    borderRadius: 8,
    marginTop: 10,
  },
  miniLabel: { fontSize: 11, color: '#6b7280' },
  miniVal: { fontSize: 13, fontWeight: '700', color: '#111827', marginTop: 2 },
  redText: { color: '#b91c1c' },
  payBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#1d4ed8',
    paddingVertical: 10,
    borderRadius: 8,
    marginTop: 12,
  },
  payBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 13 },
  clearedBadge: {
    backgroundColor: '#dcfce7',
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 12,
  },
  clearedText: { color: '#15803d', fontWeight: '700', fontSize: 12 },
  emptyBox: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 20,
    alignItems: 'center',
    marginTop: 20,
  },
  emptyText: { color: '#6b7280', fontSize: 14 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    maxHeight: '88%',
  },
  smallModal: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: '#111827', marginBottom: 8 },
  label: { fontSize: 12, fontWeight: '700', color: '#374151', marginBottom: 4 },
  input: {
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    marginBottom: 10,
  },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  cancelBtn: {
    flex: 1,
    backgroundColor: '#e5e7eb',
    paddingVertical: 11,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelText: { color: '#374151', fontWeight: '700' },
  confirmBtn: {
    flex: 1,
    backgroundColor: '#15803d',
    paddingVertical: 11,
    borderRadius: 8,
    alignItems: 'center',
  },
  confirmText: { color: '#ffffff', fontWeight: '700' },
});