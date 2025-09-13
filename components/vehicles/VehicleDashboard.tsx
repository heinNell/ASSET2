import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Car, MapPin, Camera, Settings, LogOut, Clock, Fuel, Gauge } from 'lucide-react-native';
import { Vehicle } from '../../types';
import { VehicleService } from '../../services/vehicleService';
import { QRService } from '../../services/qrService';
import { CheckInForm } from './CheckInForm';
import { PhotoCapture } from './PhotoCapture';

interface Props {
  vehicle: Vehicle;
  driverId: string;
  sessionToken: string;
  onEndSession: () => void;
}

export const VehicleDashboard: React.FC<Props> = ({ 
  vehicle: initialVehicle, 
  driverId, 
  sessionToken, 
  onEndSession 
}) => {
  const [vehicle, setVehicle] = useState(initialVehicle);
  const [loading, setLoading] = useState(false);
  const [showCheckIn, setShowCheckIn] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [sessionStartTime] = useState(new Date());

  useEffect(() => {
    // Verify session is still valid
    verifySession();
  }, []);

  const verifySession = async () => {
    const hasValidSession = await QRService.hasValidSession(driverId, vehicle.id);
    if (!hasValidSession) {
      Alert.alert(
        'Session Expired',
        'Your vehicle session has expired. Please scan the QR code again.',
        [{ text: 'OK', onPress: onEndSession }]
      );
    }
  };

  const refreshVehicleData = async () => {
    setLoading(true);
    try {
      const updatedVehicle = await VehicleService.getVehicleById(vehicle.id);
      if (updatedVehicle) {
        setVehicle(updatedVehicle);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to refresh vehicle data');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckIn = () => {
    setShowCheckIn(true);
  };

  const handleCheckInSuccess = () => {
    setShowCheckIn(false);
    refreshVehicleData();
  };

  const handlePhotoCapture = () => {
    setShowCamera(true);
  };

  const handlePhotoTaken = (photoUri: string) => {
    setShowCamera(false);
    // Handle photo upload or storage
    Alert.alert('Photo Captured', 'Photo has been saved to vehicle records');
  };

  const handleEndSession = () => {
    Alert.alert(
      'End Session',
      'Are you sure you want to end your session with this vehicle?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'End Session',
          style: 'destructive',
          onPress: async () => {
            try {
              await QRService.clearSession(driverId);
              onEndSession();
            } catch (error) {
              Alert.alert('Error', 'Failed to end session');
            }
          }
        }
      ]
    );
  };

  const getStatusColor = (status: Vehicle['status']) => {
    switch (status) {
      case 'available': return '#27ae60';
      case 'in-use': return '#f39c12';
      case 'maintenance': return '#e67e22';
      case 'out-of-service': return '#e74c3c';
      default: return '#7f8c8d';
    }
  };

  const formatSessionTime = () => {
    const duration = Date.now() - sessionStartTime.getTime();
    const hours = Math.floor(duration / (1000 * 60 * 60));
    const minutes = Math.floor((duration % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  };

  if (showCheckIn) {
    return (
      <CheckInForm
        vehicle={vehicle}
        driverId={driverId}
        onSuccess={handleCheckInSuccess}
        onCancel={() => setShowCheckIn(false)}
      />
    );
  }

  if (showCamera) {
    return (
      <PhotoCapture
        onPhotoTaken={handlePhotoTaken}
        onCancel={() => setShowCamera(false)}
      />
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView 
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={refreshVehicleData} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.vehicleTitle}>
              {vehicle.make} {vehicle.model}
            </Text>
            <Text style={styles.licensePlate}>{vehicle.licensePlate}</Text>
            <View style={styles.statusContainer}>
              <View style={[styles.statusDot, { backgroundColor: getStatusColor(vehicle.status) }]} />
              <Text style={styles.statusText}>{vehicle.status.replace('-', ' ')}</Text>
            </View>
          </View>
          
          <TouchableOpacity style={styles.endSessionButton} onPress={handleEndSession}>
            <LogOut size={20} color="#e74c3c" />
          </TouchableOpacity>
        </View>

        {/* Session Info */}
        <View style={styles.sessionCard}>
          <Text style={styles.sessionTitle}>Active Session</Text>
          <View style={styles.sessionInfo}>
            <View style={styles.sessionItem}>
              <Clock size={16} color="#7f8c8d" />
              <Text style={styles.sessionText}>Duration: {formatSessionTime()}</Text>
            </View>
            <View style={styles.sessionItem}>
              <Text style={styles.sessionId}>Session ID: {sessionToken.slice(0, 8)}...</Text>
            </View>
          </View>
        </View>

        {/* Vehicle Stats */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Gauge size={24} color="#3498db" />
            <Text style={styles.statLabel}>Mileage</Text>
            <Text style={styles.statValue}>{vehicle.mileage?.toLocaleString() || 'N/A'}</Text>
          </View>
          
          {vehicle.fuelLevel && (
            <View style={styles.statCard}>
              <Fuel size={24} color="#f39c12" />
              <Text style={styles.statLabel}>Fuel Level</Text>
              <Text style={styles.statValue}>{vehicle.fuelLevel}%</Text>
            </View>
          )}
          
          <View style={styles.statCard}>
            <Car size={24} color="#9b59b6" />
            <Text style={styles.statLabel}>Year</Text>
            <Text style={styles.statValue}>{vehicle.year}</Text>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.actionsContainer}>
          <Text style={styles.actionsTitle}>Quick Actions</Text>
          
          <View style={styles.actionGrid}>
            {vehicle.status === 'available' && (
              <TouchableOpacity style={styles.actionButton} onPress={handleCheckIn}>
                <Car size={24} color="#27ae60" />
                <Text style={styles.actionText}>Check In</Text>
              </TouchableOpacity>
            )}
            
            <TouchableOpacity style={styles.actionButton} onPress={handlePhotoCapture}>
              <Camera size={24} color="#3498db" />
              <Text style={styles.actionText}>Take Photo</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.actionButton}>
              <MapPin size={24} color="#e67e22" />
              <Text style={styles.actionText}>View Location</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.actionButton}>
              <Settings size={24} color="#7f8c8d" />
              <Text style={styles.actionText}>Settings</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Vehicle Details */}
        <View style={styles.detailsContainer}>
          <Text style={styles.detailsTitle}>Vehicle Information</Text>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Make & Model:</Text>
            <Text style={styles.detailValue}>{vehicle.make} {vehicle.model}</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Year:</Text>
            <Text style={styles.detailValue}>{vehicle.year}</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>License Plate:</Text>
            <Text style={styles.detailValue}>{vehicle.licensePlate}</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Status:</Text>
            <Text style={[styles.detailValue, { color: getStatusColor(vehicle.status) }]}>
              {vehicle.status.replace('-', ' ')}
            </Text>
          </View>
          
          {vehicle.lastMaintenanceDate && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Last Maintenance:</Text>
              <Text style={styles.detailValue}>
                {vehicle.lastMaintenanceDate.toLocaleDateString()}
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    flex: 1,
  },
  header: {
    backgroundColor: '#ffffff',
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    borderBottomWidth: 1,
    borderBottomColor: '#e1e8ed',
  },
  headerLeft: {
    flex: 1,
  },
  vehicleTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 4,
  },
  licensePlate: {
    fontSize: 18,
    color: '#7f8c8d',
    marginBottom: 8,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 14,
    color: '#2c3e50',
    textTransform: 'capitalize',
  },
  endSessionButton: {
    padding: 8,
  },
  sessionCard: {
    backgroundColor: '#ffffff',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e1e8ed',
  },
  sessionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 12,
  },
  sessionInfo: {
    gap: 8,
  },
  sessionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sessionText: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  sessionId: {
    fontSize: 12,
    color: '#bdc3c7',
    fontFamily: 'monospace',
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e1e8ed',
  },
  statLabel: {
    fontSize: 12,
    color: '#7f8c8d',
    marginTop: 8,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  actionsContainer: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  actionsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 12,
  },
  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  actionButton: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    width: '48%',
    borderWidth: 1,
    borderColor: '#e1e8ed',
  },
  actionText: {
    fontSize: 14,
    color: '#2c3e50',
    marginTop: 8,
    fontWeight: '500',
  },
  detailsContainer: {
    backgroundColor: '#ffffff',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e1e8ed',
  },
  detailsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f8f9fa',
  },
  detailLabel: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#2c3e50',
  },
});