import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  addDoc, 
  updateDoc, 
  query, 
  where, 
  orderBy,
  onSnapshot,
  serverTimestamp 
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from './firebase';
import { Vehicle, CheckInOut, DamageReport } from '../types';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { v4 as uuidv4 } from 'uuid';
import { QRService } from './qrService';

export class VehicleService {
  static async getAllVehicles(): Promise<Vehicle[]> {
    try {
      const vehiclesRef = collection(db, 'vehicles');
      const snapshot = await getDocs(vehiclesRef);
      
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        updatedAt: doc.data().updatedAt?.toDate() || new Date(),
        lastMaintenanceDate: doc.data().lastMaintenanceDate?.toDate(),
        nextMaintenanceDate: doc.data().nextMaintenanceDate?.toDate()
      })) as Vehicle[];
    } catch (error) {
      console.error('Error fetching vehicles:', error);
      // Return cached data if available
      const cached = await AsyncStorage.getItem('vehicles');
      return cached ? JSON.parse(cached) : [];
    }
  }

  static async getVehicleById(id: string): Promise<Vehicle | null> {
    try {
      const vehicleRef = doc(db, 'vehicles', id);
      const snapshot = await getDoc(vehicleRef);
      
      if (!snapshot.exists()) {
        return null;
      }

      return {
        id: snapshot.id,
        ...snapshot.data(),
        createdAt: snapshot.data().createdAt?.toDate() || new Date(),
        updatedAt: snapshot.data().updatedAt?.toDate() || new Date(),
        lastMaintenanceDate: snapshot.data().lastMaintenanceDate?.toDate(),
        nextMaintenanceDate: snapshot.data().nextMaintenanceDate?.toDate()
      } as Vehicle;
    } catch (error) {
      console.error('Error fetching vehicle:', error);
      return null;
    }
  }

  static async getVehicleByQRCode(qrCode: string): Promise<Vehicle | null> {
    try {
      const vehiclesRef = collection(db, 'vehicles');
      const q = query(vehiclesRef, where('qrCode', '==', qrCode));
      const snapshot = await getDocs(q);
      
      if (snapshot.empty) {
        return null;
      }

      const doc = snapshot.docs[0];
      return {
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        updatedAt: doc.data().updatedAt?.toDate() || new Date(),
        lastMaintenanceDate: doc.data().lastMaintenanceDate?.toDate(),
        nextMaintenanceDate: doc.data().nextMaintenanceDate?.toDate()
      } as Vehicle;
    } catch (error) {
      console.error('Error fetching vehicle by QR code:', error);
      return null;
    }
  }

  static async checkInVehicle(data: Omit<CheckInOut, 'id'>): Promise<string> {
    // Verify driver has valid session for this vehicle
    const hasValidSession = await QRService.hasValidSession(data.driverId, data.vehicleId);
    if (!hasValidSession) {
      throw new Error('Invalid or expired vehicle session. Please scan QR code again.');
    }

    try {
      // Upload photos first
      const photoUrls = await this.uploadPhotos(data.photos, 'checkin');
      
      const checkInData = {
        ...data,
        photos: photoUrls,
        timestamp: serverTimestamp()
      };

      // Add check-in record
      const checkInRef = await addDoc(collection(db, 'checkins'), checkInData);
      
      // Update vehicle status
      await updateDoc(doc(db, 'vehicles', data.vehicleId), {
        status: 'in-use',
        currentDriverId: data.driverId,
        mileage: data.mileage,
        fuelLevel: data.fuelLevel,
        updatedAt: serverTimestamp()
      });

      return checkInRef.id;
    } catch (error) {
      console.error('Error checking in vehicle:', error);
      // Store offline for later sync
      await this.storeOfflineData('check-in', data);
      throw error;
    }
  }

  static async checkOutVehicle(data: Omit<CheckInOut, 'id'>): Promise<string> {
    // Verify driver has valid session for this vehicle
    const hasValidSession = await QRService.hasValidSession(data.driverId, data.vehicleId);
    if (!hasValidSession) {
      throw new Error('Invalid or expired vehicle session. Please scan QR code again.');
    }

    try {
      // Upload photos first
      const photoUrls = await this.uploadPhotos(data.photos, 'checkout');
      
      const checkOutData = {
        ...data,
        photos: photoUrls,
        timestamp: serverTimestamp()
      };

      // Add check-out record
      const checkOutRef = await addDoc(collection(db, 'checkouts'), checkOutData);
      
      // Update vehicle status
      await updateDoc(doc(db, 'vehicles', data.vehicleId), {
        status: 'available',
        currentDriverId: null,
        mileage: data.mileage,
        fuelLevel: data.fuelLevel,
        updatedAt: serverTimestamp()
      });

      // Clear vehicle session after successful checkout
      await QRService.clearSession(data.driverId);

      return checkOutRef.id;
    } catch (error) {
      console.error('Error checking out vehicle:', error);
      // Store offline for later sync
      await this.storeOfflineData('check-out', data);
      throw error;
    }
  }

  static async uploadPhotos(photoUris: string[], folder: string): Promise<string[]> {
    const uploadPromises = photoUris.map(async (uri) => {
      try {
        const response = await fetch(uri);
        const blob = await response.blob();
        const filename = `${folder}/${uuidv4()}.jpg`;
        const storageRef = ref(storage, filename);
        
        await uploadBytes(storageRef, blob);
        return await getDownloadURL(storageRef);
      } catch (error) {
        console.error('Error uploading photo:', error);
        return uri; // Return local URI if upload fails
      }
    });

    return Promise.all(uploadPromises);
  }

  static async reportDamage(damageReport: Omit<DamageReport, 'id'>): Promise<string> {
    try {
      const photoUrls = await this.uploadPhotos(damageReport.photos, 'damage');
      
      const reportData = {
        ...damageReport,
        photos: photoUrls,
        createdAt: serverTimestamp()
      };

      const reportRef = await addDoc(collection(db, 'damageReports'), reportData);
      
      // Update vehicle status if severe damage
      if (damageReport.severity === 'severe') {
        await updateDoc(doc(db, 'vehicles', damageReport.vehicleId), {
          status: 'out-of-service',
          updatedAt: serverTimestamp()
        });
      }

      return reportRef.id;
    } catch (error) {
      console.error('Error reporting damage:', error);
      await this.storeOfflineData('damage', damageReport);
      throw error;
    }
  }

  private static async storeOfflineData(type: string, data: any): Promise<void> {
    try {
      const offlineData = {
        id: uuidv4(),
        type,
        data,
        timestamp: new Date(),
        synced: false
      };

      const existing = await AsyncStorage.getItem('offlineData');
      const offlineArray = existing ? JSON.parse(existing) : [];
      offlineArray.push(offlineData);
      
      await AsyncStorage.setItem('offlineData', JSON.stringify(offlineArray));
    } catch (error) {
      console.error('Error storing offline data:', error);
    }
  }

  static async syncOfflineData(): Promise<void> {
    try {
      const offlineData = await AsyncStorage.getItem('offlineData');
      if (!offlineData) return;

      const dataArray = JSON.parse(offlineData);
      const unsyncedData = dataArray.filter((item: any) => !item.synced);

      for (const item of unsyncedData) {
        try {
          switch (item.type) {
            case 'check-in':
              await this.checkInVehicle(item.data);
              break;
            case 'check-out':
              await this.checkOutVehicle(item.data);
              break;
            case 'damage':
              await this.reportDamage(item.data);
              break;
          }
          item.synced = true;
        } catch (error) {
          console.error('Error syncing item:', error);
        }
      }

      // Remove synced items
      const remainingData = dataArray.filter((item: any) => !item.synced);
      await AsyncStorage.setItem('offlineData', JSON.stringify(remainingData));
    } catch (error) {
      console.error('Error syncing offline data:', error);
    }
  }
}