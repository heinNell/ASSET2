import * as Location from 'expo-location';
import { LocationUpdate } from '../types';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { QRService } from './qrService';

export class LocationService {
  private static watchId: Location.LocationSubscription | null = null;

  static async requestPermissions(): Promise<boolean> {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        return false;
      }

      const backgroundStatus = await Location.requestBackgroundPermissionsAsync();
      return backgroundStatus.status === 'granted';
    } catch (error) {
      console.error('Error requesting location permissions:', error);
      return false;
    }
  }

  static async getCurrentLocation(): Promise<Location.LocationObject | null> {
    try {
      const hasPermission = await this.requestPermissions();
      if (!hasPermission) {
        throw new Error('Location permission not granted');
      }

      return await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High
      });
    } catch (error) {
      console.error('Error getting current location:', error);
      return null;
    }
  }

  static async startTracking(vehicleId: string, driverId: string): Promise<void> {
    // Verify driver has valid session for this vehicle
    const hasValidSession = await QRService.hasValidSession(driverId, vehicleId);
    if (!hasValidSession) {
      throw new Error('Invalid or expired vehicle session. Cannot start tracking.');
    }

    try {
      const hasPermission = await this.requestPermissions();
      if (!hasPermission) {
        throw new Error('Location permission not granted');
      }

      // Stop existing tracking
      if (this.watchId) {
        await this.stopTracking();
      }

      this.watchId = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 30000, // Update every 30 seconds
          distanceInterval: 50, // Update every 50 meters
        },
        async (location) => {
          await this.updateVehicleLocation(vehicleId, driverId, location);
        }
      );
    } catch (error) {
      console.error('Error starting location tracking:', error);
      throw error;
    }
  }

  static async stopTracking(): Promise<void> {
    try {
      if (this.watchId) {
        this.watchId.remove();
        this.watchId = null;
      }
    } catch (error) {
      console.error('Error stopping location tracking:', error);
    }
  }

  private static async updateVehicleLocation(
    vehicleId: string, 
    driverId: string, 
    location: Location.LocationObject
  ): Promise<void> {
    try {
      const locationUpdate: Omit<LocationUpdate, 'id'> = {
        vehicleId,
        driverId,
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        timestamp: new Date(location.timestamp),
        speed: location.coords.speed || undefined,
        heading: location.coords.heading || undefined
      };

      // Try to save to Firebase
      await addDoc(collection(db, 'locationUpdates'), {
        ...locationUpdate,
        timestamp: serverTimestamp()
      });

      // Also cache locally
      await AsyncStorage.setItem(`lastLocation_${vehicleId}`, JSON.stringify(locationUpdate));
    } catch (error) {
      console.error('Error updating vehicle location:', error);
      
      // Store offline for later sync
      const offlineData = await AsyncStorage.getItem('offlineLocationUpdates');
      const updates = offlineData ? JSON.parse(offlineData) : [];
      updates.push({
        vehicleId,
        driverId,
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        timestamp: new Date(location.timestamp),
        speed: location.coords.speed || undefined,
        heading: location.coords.heading || undefined,
        synced: false
      });
      
      await AsyncStorage.setItem('offlineLocationUpdates', JSON.stringify(updates));
    }
  }

  static async getLastKnownLocation(vehicleId: string): Promise<LocationUpdate | null> {
    try {
      const cached = await AsyncStorage.getItem(`lastLocation_${vehicleId}`);
      return cached ? JSON.parse(cached) : null;
    } catch (error) {
      console.error('Error getting last known location:', error);
      return null;
    }
  }
}