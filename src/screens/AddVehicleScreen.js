import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { collection, addDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { Ionicons } from '@expo/vector-icons';
import { db, storage } from '../config/firebase';
import {
  KEYS,
  loadLocalCollection,
  saveLocalCollection,
  queuePendingOperation,
} from '../services/localStore';

export default function AddVehicleScreen({ navigation }) {
  const [title, setTitle] = useState('');
  const [modelYear, setModelYear] = useState('');
  const [engineNo, setEngineNo] = useState('');
  const [chassisNo, setChassisNo] = useState('');
  const [regNo, setRegNo] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [imageUri, setImageUri] = useState(null);
  const [saving, setSaving] = useState(false);

  const pickImage = async (fromCamera = false) => {
    const permission = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert('Permission Required', 'Please allow camera/gallery access.');
      return;
    }

    const result = fromCamera
      ? await ImagePicker.launchCameraAsync({
          quality: 0.6,
          allowsEditing: true,
        })
      : await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          quality: 0.6,
          allowsEditing: true,
        });

    if (!result.canceled && result.assets?.[0]?.uri) {
      setImageUri(result.assets[0].uri);
    }
  };

  const uploadImageIfOnline = async (localUri) => {
    try {
      const response = await fetch(localUri);
      const blob = await response.blob();
      const fileRef = ref(storage, `vehicles/${Date.now()}_${Math.random().toString(36).slice(2, 7)}.jpg`);
      await uploadBytes(fileRef, blob);
      return await getDownloadURL(fileRef);
    } catch (err) {
      console.log('Offline image fallback:', err.message);
      return localUri;
    }
  };

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Missing Info', 'Please enter tractor/vehicle name or model.');
      return;
    }

    setSaving(true);
    const localId = `local_${Date.now()}`;
    let finalImageUrl = imageUri || null;

    if (imageUri) {
      finalImageUrl = await uploadImageIfOnline(imageUri);
    }

    const newVehicle = {
      id: localId,
      title: title.trim(),
      modelYear: modelYear.trim(),
      engineNo: engineNo.trim(),
      chassisNo: chassisNo.trim(),
      regNo: regNo.trim(),
      purchasePrice: Number(purchasePrice) || 0,
      status: 'available',
      imageUrl: finalImageUrl,
      createdAt: new Date().toISOString(),
    };

    try {
      const currentList = await loadLocalCollection(KEYS.VEHICLES);
      await saveLocalCollection(KEYS.VEHICLES, [newVehicle, ...currentList]);

      try {
        const docRef = await addDoc(collection(db, 'vehicles'), newVehicle);
        const updatedList = [
          { ...newVehicle, id: docRef.id },
          ...currentList,
        ];
        await saveLocalCollection(KEYS.VEHICLES, updatedList);
      } catch (cloudErr) {
        console.log('Saved offline, queued for sync:', cloudErr.message);
        await queuePendingOperation({
          type: 'ADD_VEHICLE',
          payload: newVehicle,
        });
      }

      Alert.alert('Saved', 'Vehicle record added successfully.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.label}>Vehicle / Tractor Model *</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. Massey Ferguson 240 / Honda Civic"
        value={title}
        onChangeText={setTitle}
      />

      <Text style={styles.label}>Model Year</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. 2022"
        keyboardType="numeric"
        value={modelYear}
        onChangeText={setModelYear}
      />

      <Text style={styles.label}>Engine Number</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter engine number"
        value={engineNo}
        onChangeText={setEngineNo}
      />

      <Text style={styles.label}>Chassis Number</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter chassis number"
        value={chassisNo}
        onChangeText={setChassisNo}
      />

      <Text style={styles.label}>Registration Number</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. LEA-1234"
        value={regNo}
        onChangeText={setRegNo}
      />

      <Text style={styles.label}>Purchase / Showroom Price (Rs)</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. 2200000"
        keyboardType="numeric"
        value={purchasePrice}
        onChangeText={setPurchasePrice}
      />

      <Text style={styles.label}>Vehicle Photo (تصویر)</Text>
      <View style={styles.photoButtons}>
        <TouchableOpacity
          style={styles.photoBtn}
          onPress={() => pickImage(true)}
        >
          <Ionicons name="camera" size={20} color="#1d4ed8" />
          <Text style={styles.photoBtnText}>Camera</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.photoBtn}
          onPress={() => pickImage(false)}
        >
          <Ionicons name="images" size={20} color="#1d4ed8" />
          <Text style={styles.photoBtnText}>Gallery</Text>
        </TouchableOpacity>
      </View>

      {imageUri ? (
        <Image source={{ uri: imageUri }} style={styles.previewImage} />
      ) : null}

      <TouchableOpacity
        style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
        onPress={handleSave}
        disabled={saving}
      >
        {saving ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text style={styles.saveBtnText}>Save Vehicle Record</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6' },
  content: { padding: 14, paddingBottom: 32 },
  label: { fontSize: 13, fontWeight: '700', color: '#374151', marginBottom: 5 },
  input: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 12,
  },
  photoButtons: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  photoBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#93c5fd',
    paddingVertical: 10,
    borderRadius: 8,
  },
  photoBtnText: { color: '#1d4ed8', fontWeight: '700' },
  previewImage: {
    width: '100%',
    height: 200,
    borderRadius: 10,
    marginBottom: 14,
    resizeMode: 'cover',
  },
  saveBtn: {
    backgroundColor: '#15803d',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 4,
  },
  saveBtnDisabled: { opacity: 0.7 },
  saveBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 15 },
});