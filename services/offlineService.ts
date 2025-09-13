import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { VehicleService } from './vehicleService';
import { OfflineData } from '../types';

export class OfflineService {
  private static isOnline = true;
  private static syncInProgress = false;

  static async initialize() {
    // Monitor network state
    NetInfo.addEventListener(state => {
      const wasOffline = !this.isOnline;
      this.isOnline = state.isConnected ?? false;
      
      // If we just came back online, sync data
      if (wasOffline && this.isOnline && !this.syncInProgress) {
        this.syncAllData();
      }
    });
  }

  static async storeOfflineData(type: string, data: any): Promise<void> {
    try {
      const offlineData: OfflineData = {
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

  static async getOfflineData(): Promise<OfflineData[]> {
    try {
      const data = await AsyncStorage.getItem('offlineData');
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error getting offline data:', error);
      return [];
    }
  }

  static async syncAllData(): Promise<void> {
    if (this.syncInProgress || !this.isOnline) {
      return;
    }

    this.syncInProgress = true;

    try {
      // Sync vehicle data
      await VehicleService.syncOfflineData();
      
      // Sync location data
      await this.syncLocationUpdates();
      
      console.log('Offline data sync completed');
    } catch (error) {
      console.error('Error syncing offline data:', error);
    } finally {
      this.syncInProgress = false;
    }
  }

  private static async syncLocationUpdates(): Promise<void> {
    try {
      const offlineUpdates = await AsyncStorage.getItem('offlineLocationUpdates');
      if (!offlineUpdates) return;

      const updates = JSON.parse(offlineUpdates);
      const unsyncedUpdates = updates.filter((update: any) => !update.synced);

      for (const update of unsyncedUpdates) {
        try {
          // Sync location update to Firebase
          // This would be implemented in the LocationService
          update.synced = true;
        } catch (error) {
          console.error('Error syncing location update:', error);
        }
      }

      // Remove synced updates
      const remainingUpdates = updates.filter((update: any) => !update.synced);
      await AsyncStorage.setItem('offlineLocationUpdates', JSON.stringify(remainingUpdates));
    } catch (error) {
      console.error('Error syncing location updates:', error);
    }
  }

  static async clearSyncedData(): Promise<void> {
    try {
      const offlineData = await this.getOfflineData();
      const unsyncedData = offlineData.filter(item => !item.synced);
      await AsyncStorage.setItem('offlineData', JSON.stringify(unsyncedData));
    } catch (error) {
      console.error('Error clearing synced data:', error);
    }
  }

  static getNetworkStatus(): boolean {
    return this.isOnline;
  }

  static isSyncInProgress(): boolean {
    return this.syncInProgress;
  }
}