export interface User {
  id: string;
  email: string;
  role: 'driver' | 'manager' | 'admin';
  name: string;
  createdAt: Date;
  isActive: boolean;
}

export interface Vehicle {
  id: string;
  licensePlate: string;
  make: string;
  model: string;
  year: number;
  status: 'available' | 'in-use' | 'maintenance' | 'out-of-service';
  qrCode: string;
  qrCodePath?: string; // Firebase Storage URL for QR code image
  qrCodeGenerated: boolean;
  currentDriverId?: string;
  mileage: number;
  fuelLevel?: number;
  lastMaintenanceDate?: Date;
  nextMaintenanceDate?: Date;
  location?: {
    latitude: number;
    longitude: number;
    timestamp: Date;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface CheckInOut {
  id: string;
  vehicleId: string;
  driverId: string;
  type: 'check-in' | 'check-out';
  timestamp: Date;
  location: {
    latitude: number;
    longitude: number;
  };
  mileage: number;
  fuelLevel?: number;
  photos: string[];
  signature?: string;
  notes?: string;
  voiceNote?: string;
  damageReport?: DamageReport;
}

export interface DamageReport {
  id: string;
  vehicleId: string;
  reportedBy: string;
  description: string;
  photos: string[];
  severity: 'minor' | 'moderate' | 'severe';
  status: 'reported' | 'in-review' | 'approved' | 'resolved';
  createdAt: Date;
}

export interface MaintenanceRecord {
  id: string;
  vehicleId: string;
  type: 'scheduled' | 'repair' | 'inspection';
  description: string;
  scheduledDate: Date;
  completedDate?: Date;
  status: 'scheduled' | 'in-progress' | 'completed' | 'cancelled';
  cost?: number;
  technician?: string;
  notes?: string;
  photos?: string[];
  createdAt: Date;
}

export interface LocationUpdate {
  id: string;
  vehicleId: string;
  driverId: string;
  latitude: number;
  longitude: number;
  timestamp: Date;
  speed?: number;
  heading?: number;
}

export interface OfflineData {
  type: 'check-in' | 'check-out' | 'location' | 'maintenance' | 'damage';
  data: any;
  timestamp: Date;
  synced: boolean;
}

export interface QRScanAttempt {
  id: string;
  driverId: string;
  vehicleId?: string;
  scannedCode: string;
  timestamp: Date;
  result: 'success' | 'invalid' | 'unauthorized' | 'vehicle_unavailable';
  location?: {
    latitude: number;
    longitude: number;
  };
}

export interface VehicleSession {
  vehicleId: string;
  driverId: string;
  startTime: Date;
  isActive: boolean;
  lastActivity: Date;
  sessionToken: string;
}

export interface QRCodeData {
  vehicleId: string;
  timestamp: Date;
  signature: string; // For validation
}</parameter>


  export type Vehicle = {
  id: string;
  licensePlate: string;
  make: string;
  model: string;
  status: 'in-use' | 'maintenance' | 'available';
  currentDriverId?: string;
  mileage?: number;
  fuelLevel?: number;
};

export type LocationUpdate = {
  latitude: number;
  longitude: number;
  timestamp: Date;
  speed?: number;
};
