import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  RefreshControl,
  Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { QrCode, Plus, Search, Shield } from 'lucide-react-native';
import { Vehicle, User } from '../../types';
import { VehicleService } from '../../services/vehicleService';
import { AuthService } from '../../services/authService';
import { QRService } from '../../services/qrService';
import { VehicleActivation } from '../../components/vehicles/VehicleActivation';
import { VehicleDashboard } from '../../components/vehicles/VehicleDashboard';
import { LoginScreen } from '../../components/auth/LoginScreen';

export default function VehiclesScreen() {
  const [user, setUser] = useState<User | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeVehicle, setActiveVehicle] = useState<Vehicle | null>(null);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [showActivation, setShowActivation] = useState(false);
  const isMounted = useRef(false);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    const unsubscribe = AuthService.onAuthStateChanged((firebaseUser) => {
      if (firebaseUser) {
        loadUserAndVehicles();
        checkActiveSession();
      } else {
        if (isMounted.current) {
          setUser(null);
          setVehicles([]);
          setActiveVehicle(null);
          setSessionToken(null);
        }
      }
    });

    return unsubscribe;
  }, []);

  const checkActiveSession = async () => {
    if (!user || !isMounted.current) return;
    
    try {
      const session = await QRService.getActiveSession(user.id);
      if (session) {
        const vehicle = await VehicleService.getVehicleById(session.vehicleId);
        if (vehicle && isMounted.current) {
          setActiveVehicle(vehicle);
          setSessionToken(session.sessionToken);
        }
      }
    } catch (error) {
      console.error('Error checking active session:', error);
    }
  };

  const loadUserAndVehicles = async () => {
    if (!isMounted.current) return;
    setLoading(true);
    try {
      // Load vehicles
      const vehicleData = await VehicleService.getAllVehicles();
      if (isMounted.current) {
        setVehicles(vehicleData);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to load vehicles');
    } finally {
      if (isMounted.current) {
        setLoading(false);
      }
    }
  };

  const handleVehicleActivated = (vehicle: Vehicle, token: string) => {
    if (!isMounted.current) return;
    setActiveVehicle(vehicle);
    setSessionToken(token);
    setShowActivation(false);
  };

  const handleEndSession = () => {
    if (!isMounted.current) return;
    setActiveVehicle(null);
    setSessionToken(null);
    setShowActivation(false);
    loadUserAndVehicles();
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

  const renderVehicle = ({ item }: { item: Vehicle }) => (
    <View style={styles.vehicleCard}>
      <View style={styles.vehicleHeader}>
        <Text style={styles.vehiclePlate}>{item.licensePlate}</Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
          <Text style={styles.statusText}>{item.status.replace('-', ' ')}</Text>
        </View>
      </View>
      
      <Text style={styles.vehicleInfo}>
        {item.make} {item.model} ({item.year})
      </Text>
      
      <View style={styles.vehicleStats}>
        <Text style={styles.statText}>Mileage: {item.mileage?.toLocaleString() || 'N/A'}</Text>
        {item.fuelLevel && (
          <Text style={styles.statText}>Fuel: {item.fuelLevel}%</Text>
        )}
      </View>
    </View>
  );

  if (!user) {
    return <LoginScreen onLoginSuccess={setUser} />;
  }

  if (showActivation) {
    return (
      <VehicleActivation
        driverId={user.id}
        onVehicleActivated={handleVehicleActivated}
      />
    );
  }

  if (activeVehicle && sessionToken) {
    return (
      <VehicleDashboard
        vehicle={activeVehicle}
        driverId={user.id}
        sessionToken={sessionToken}
        onEndSession={handleEndSession}
      />
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Fleet Manager</Text>
          <Text style={styles.subtitle}>Welcome, {user.name}</Text>
        </View>
        
        <View style={styles.headerActions}>
          <TouchableOpacity 
            style={styles.activationButton}
            onPress={() => setShowActivation(true)}
          >
            <Shield size={20} color="#ffffff" />
            <Text style={styles.activationButtonText}>Activate Vehicle</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Active Session Indicator */}
      {activeVehicle && (
        <View style={styles.activeSessionBanner}>
          <Shield size={16} color="#27ae60" />
          <Text style={styles.activeSessionText}>
            Active: {activeVehicle.licensePlate}
          </Text>
          <TouchableOpacity onPress={handleEndSession}>
            <Text style={styles.endSessionText}>End</Text>
          </TouchableOpacity>
        </View>
      )}

      <FlatList
        data={vehicles}
        renderItem={renderVehicle}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={loadUserAndVehicles}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No vehicles available</Text>
            <Text style={styles.emptySubtext}>Pull to refresh</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e1e8ed',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  subtitle: {
    fontSize: 14,
    color: '#7f8c8d',
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  activationButton: {
    backgroundColor: '#3498db',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  activationButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  activeSessionBanner: {
    backgroundColor: '#d4edda',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#c3e6cb',
  },
  activeSessionText: {
    flex: 1,
    color: '#155724',
    fontSize: 14,
    fontWeight: '500',
  },
  endSessionText: {
    color: '#155724',
    fontSize: 12,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  list: {
    padding: 16,
    gap: 12,
  },
  vehicleCard: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e1e8ed',
  },
  vehicleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  vehiclePlate: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 16,
  },
  statusText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  vehicleInfo: {
    fontSize: 16,
    color: '#7f8c8d',
    marginBottom: 8,
  },
  vehicleStats: {
    flexDirection: 'row',
    gap: 16,
  },
  statText: {
    fontSize: 14,
    color: '#95a5a6',
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: 60,
  },
  emptyText: {
    fontSize: 18,
    color: '#7f8c8d',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#bdc3c7',
  },
});