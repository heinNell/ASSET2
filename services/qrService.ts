import QRCode from 'react-native-qrcode-svg';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { doc, updateDoc, addDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { storage, db } from './firebase';
import { Vehicle, QRScanAttempt, QRCodeData } from '../types';
import { v4 as uuidv4 } from 'uuid';
import AsyncStorage from '@react-native-async-storage/async-storage';

export class QRService {
  private static readonly QR_EXPIRY_HOURS = 24;
  private static readonly SESSION_TIMEOUT_MINUTES = 480; // 8 hours

  /**
   * Generate QR code for a vehicle
   */
  static async generateVehicleQRCode(vehicle: Vehicle): Promise<string> {
    try {
      const qrData: QRCodeData = {
        vehicleId: vehicle.id,
        timestamp: new Date(),
        signature: this.generateSignature(vehicle.id)
      };

      const qrDataString = JSON.stringify(qrData);
      
      // Generate QR code as SVG
      const qrCodeSvg = new QRCode({
        value: qrDataString,
        size: 200,
        color: '#000000',
        backgroundColor: '#ffffff',
      });

      // Convert to image and upload to Firebase Storage
      const filename = `qr-codes/${vehicle.id}_${Date.now()}.png`;
      const storageRef = ref(storage, filename);
      
      // For now, we'll store the QR data string directly
      // In production, you'd convert SVG to PNG and upload
      const qrCodeUrl = await this.uploadQRCode(qrDataString, filename);
      
      // Update vehicle document with QR code path
      await updateDoc(doc(db, 'vehicles', vehicle.id), {
        qrCode: qrDataString,
        qrCodePath: qrCodeUrl,
        qrCodeGenerated: true,
        updatedAt: new Date()
      });

      return qrCodeUrl;
    } catch (error) {
      console.error('Error generating QR code:', error);
      throw new Error('Failed to generate QR code for vehicle');
    }
  }

  /**
   * Validate scanned QR code and return vehicle data
   */
  static async validateQRCode(scannedCode: string, driverId: string): Promise<{
    isValid: boolean;
    vehicle?: Vehicle;
    error?: string;
  }> {
    try {
      // Parse QR code data
      let qrData: QRCodeData;
      try {
        qrData = JSON.parse(scannedCode);
      } catch {
        await this.logScanAttempt(driverId, undefined, scannedCode, 'invalid');
        return { isValid: false, error: 'Invalid QR code format' };
      }

      // Validate signature
      if (!this.validateSignature(qrData.vehicleId, qrData.signature)) {
        await this.logScanAttempt(driverId, qrData.vehicleId, scannedCode, 'invalid');
        return { isValid: false, error: 'QR code signature invalid' };
      }

      // Check if QR code is expired (optional)
      const qrAge = Date.now() - new Date(qrData.timestamp).getTime();
      const maxAge = this.QR_EXPIRY_HOURS * 60 * 60 * 1000;
      if (qrAge > maxAge) {
        await this.logScanAttempt(driverId, qrData.vehicleId, scannedCode, 'invalid');
        return { isValid: false, error: 'QR code has expired' };
      }

      // Fetch vehicle data
      const vehicleRef = doc(db, 'vehicles', qrData.vehicleId);
      const vehicleSnap = await getDocs(query(collection(db, 'vehicles'), where('id', '==', qrData.vehicleId)));
      
      if (vehicleSnap.empty) {
        await this.logScanAttempt(driverId, qrData.vehicleId, scannedCode, 'invalid');
        return { isValid: false, error: 'Vehicle not found' };
      }

      const vehicleDoc = vehicleSnap.docs[0];
      const vehicle = {
        id: vehicleDoc.id,
        ...vehicleDoc.data(),
        createdAt: vehicleDoc.data().createdAt?.toDate() || new Date(),
        updatedAt: vehicleDoc.data().updatedAt?.toDate() || new Date(),
      } as Vehicle;

      // Check if vehicle is available for the driver
      if (vehicle.status === 'maintenance' || vehicle.status === 'out-of-service') {
        await this.logScanAttempt(driverId, qrData.vehicleId, scannedCode, 'vehicle_unavailable');
        return { isValid: false, error: 'Vehicle is not available' };
      }

      // Check if vehicle is already in use by another driver
      if (vehicle.currentDriverId && vehicle.currentDriverId !== driverId) {
        await this.logScanAttempt(driverId, qrData.vehicleId, scannedCode, 'unauthorized');
        return { isValid: false, error: 'Vehicle is currently in use by another driver' };
      }

      // Log successful scan
      await this.logScanAttempt(driverId, qrData.vehicleId, scannedCode, 'success');

      return { isValid: true, vehicle };
    } catch (error) {
      console.error('Error validating QR code:', error);
      await this.logScanAttempt(driverId, undefined, scannedCode, 'invalid');
      return { isValid: false, error: 'Failed to validate QR code' };
    }
  }

  /**
   * Create vehicle session after successful QR scan
   */
  static async createVehicleSession(vehicleId: string, driverId: string): Promise<string> {
    const sessionToken = uuidv4();
    const session = {
      vehicleId,
      driverId,
      startTime: new Date(),
      isActive: true,
      lastActivity: new Date(),
      sessionToken
    };

    // Store session locally
    await AsyncStorage.setItem(`vehicleSession_${driverId}`, JSON.stringify(session));
    
    // Also store in Firestore for cross-device sync
    await addDoc(collection(db, 'vehicleSessions'), {
      ...session,
      startTime: new Date(),
      lastActivity: new Date()
    });

    return sessionToken;
  }

  /**
   * Get active vehicle session for driver
   */
  static async getActiveSession(driverId: string): Promise<{
    vehicleId: string;
    sessionToken: string;
    isValid: boolean;
  } | null> {
    try {
      const sessionData = await AsyncStorage.getItem(`vehicleSession_${driverId}`);
      if (!sessionData) return null;

      const session = JSON.parse(sessionData);
      
      // Check if session is still valid (not expired)
      const sessionAge = Date.now() - new Date(session.lastActivity).getTime();
      const maxAge = this.SESSION_TIMEOUT_MINUTES * 60 * 1000;
      
      if (sessionAge > maxAge || !session.isActive) {
        await this.clearSession(driverId);
        return null;
      }

      // Update last activity
      session.lastActivity = new Date();
      await AsyncStorage.setItem(`vehicleSession_${driverId}`, JSON.stringify(session));

      return {
        vehicleId: session.vehicleId,
        sessionToken: session.sessionToken,
        isValid: true
      };
    } catch (error) {
      console.error('Error getting active session:', error);
      return null;
    }
  }

  /**
   * Clear vehicle session
   */
  static async clearSession(driverId: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(`vehicleSession_${driverId}`);
      
      // Mark session as inactive in Firestore
      const sessionsQuery = query(
        collection(db, 'vehicleSessions'),
        where('driverId', '==', driverId),
        where('isActive', '==', true)
      );
      
      const sessions = await getDocs(sessionsQuery);
      const updatePromises = sessions.docs.map(doc => 
        updateDoc(doc.ref, { isActive: false, endTime: new Date() })
      );
      
      await Promise.all(updatePromises);
    } catch (error) {
      console.error('Error clearing session:', error);
    }
  }

  /**
   * Check if driver has valid session for specific vehicle
   */
  static async hasValidSession(driverId: string, vehicleId: string): Promise<boolean> {
    const session = await this.getActiveSession(driverId);
    return session?.vehicleId === vehicleId && session.isValid;
  }

  /**
   * Upload QR code to Firebase Storage
   */
  private static async uploadQRCode(qrData: string, filename: string): Promise<string> {
    try {
      // Create a simple text file with QR data for now
      // In production, this would be a PNG image
      const blob = new Blob([qrData], { type: 'text/plain' });
      const storageRef = ref(storage, filename);
      
      await uploadBytes(storageRef, blob);
      return await getDownloadURL(storageRef);
    } catch (error) {
      console.error('Error uploading QR code:', error);
      throw error;
    }
  }

  /**
   * Generate signature for QR code validation
   */
  private static generateSignature(vehicleId: string): string {
    // Simple signature generation - in production use proper cryptographic signing
    const data = `${vehicleId}_${process.env.EXPO_PUBLIC_QR_SECRET || 'default_secret'}`;
    return Buffer.from(data).toString('base64');
  }

  /**
   * Validate QR code signature
   */
  private static validateSignature(vehicleId: string, signature: string): boolean {
    const expectedSignature = this.generateSignature(vehicleId);
    return signature === expectedSignature;
  }

  /**
   * Log QR scan attempts
   */
  private static async logScanAttempt(
    driverId: string,
    vehicleId: string | undefined,
    scannedCode: string,
    result: 'success' | 'invalid' | 'unauthorized' | 'vehicle_unavailable'
  ): Promise<void> {
    try {
      const scanAttempt: Omit<QRScanAttempt, 'id'> = {
        driverId,
        vehicleId,
        scannedCode,
        timestamp: new Date(),
        result
      };

      await addDoc(collection(db, 'qrScans'), scanAttempt);
    } catch (error) {
      console.error('Error logging scan attempt:', error);
    }
  }
}