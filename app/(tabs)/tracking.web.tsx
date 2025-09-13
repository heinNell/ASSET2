import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LocationService } from '../../services/locationService';
import { VehicleService } from '../../services/vehicleService';
import { Vehicle, LocationUpdate } from '../../types';
import { MapPin, Navigation, Clock, Globe } from 'lucide-react-native';

export default function TrackingScreen() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [lastLocation, setLastLocation] = useState<LocationUpdate | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadVehicles();
  }, []);

  useEffect(() => {
    if (selectedVehicle) {
      loadLastLocation(selectedVehicle.id);
    }
  }, [selectedVehicle]);

  const loadVehicles = async () => {
    try {
      const vehicleData = await VehicleService.getAllVehicles();
      const activeVehicles = vehicleData.filter(v => v.status === 'in-use');
      setVehicles(activeVehicles);
      
      if (activeVehicles.length > 0 && !selectedVehicle) {
        setSelectedVehicle(activeVehicles[0]);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to load vehicles');
    } finally {
      setLoading(false);
    }
  };

  const loadLastLocation = async (vehicleId: string) => {
    try {
      const location = await LocationService.getLastKnownLocation(vehicleId);
      setLastLocation(location);
    } catch (error) {
      console.error('Error loading location:', error);
    }
  };

  const formatTime = (date: Date | string) => {
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (date: Date | string) => {
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleDateString();
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading tracking data...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (vehicles.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.emptyContainer}>
          <MapPin size={48} color="#bdc3c7" />
          <Text style={styles.emptyTitle}>No Active Vehicles</Text>
          <Text style={styles.emptyText}>
            Vehicles will appear here once they are checked in
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Vehicle Tracking</Text>
        <Text style={styles.subtitle}>{vehicles.length} active vehicle(s)</Text>
      </View>

      {/* Vehicle Selector */}
      <ScrollView 
        horizontal 
        style={styles.vehicleSelector}
        contentContainerStyle={styles.vehicleSelectorContent}
        showsHorizontalScrollIndicator={false}
      >
        {vehicles.map((vehicle) => (
          <TouchableOpacity
            key={vehicle.id}
            style={[
              styles.vehicleTab,
              selectedVehicle?.id === vehicle.id && styles.vehicleTabSelected
            ]}
            onPress={() => setSelectedVehicle(vehicle)}
          >
            <Text style={[
              styles.vehicleTabText,
              selectedVehicle?.id === vehicle.id && styles.vehicleTabTextSelected
            ]}>
              {vehicle.licensePlate}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Web Map Placeholder */}
      <View style={styles.mapContainer}>
        <View style={styles.webMapPlaceholder}>
          <Globe size={64} color="#3498db" />
          <Text style={styles.webMapTitle}>Interactive Map</Text>
          <Text style={styles.webMapSubtitle}>
            Real-time vehicle tracking is available on mobile devices
          </Text>
          
          {lastLocation && (
            <View style={styles.locationInfo}>
              <Text style={styles.locationTitle}>Last Known Location</Text>
              <Text style={styles.locationCoords}>
                📍 {lastLocation.latitude.toFixed(6)}, {lastLocation.longitude.toFixed(6)}
              </Text>
              <Text style={styles.locationTime}>
                Updated: {formatTime(lastLocation.timestamp)}
              </Text>
              {lastLocation.speed && (
                <Text style={styles.locationSpeed}>
                  Speed: {Math.round(lastLocation.speed * 2.237)} mph
                </Text>
              )}
            </View>
          )}
        </View>
      </View>

      {/* Vehicle Info Panel */}
      {selectedVehicle && (
        <View style={styles.infoPanel}>
          <View style={styles.infoPanelHeader}>
            <Text style={styles.infoPanelTitle}>
              {selectedVehicle.make} {selectedVehicle.model}
            </Text>
            <Text style={styles.infoPanelPlate}>
              {selectedVehicle.licensePlate}
            </Text>
          </View>

          <View style={styles.infoGrid}>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Current Driver</Text>
              <Text style={styles.infoValue}>
                {selectedVehicle.currentDriverId || 'Unknown'}
              </Text>
            </View>
            
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Mileage</Text>
              <Text style={styles.infoValue}>
                {selectedVehicle.mileage?.toLocaleString() || 'N/A'} mi
              </Text>
            </View>

            {selectedVehicle.fuelLevel && (
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Fuel Level</Text>
                <Text style={styles.infoValue}>{selectedVehicle.fuelLevel}%</Text>
              </View>
            )}

            {lastLocation && (
              <>
                <View style={styles.infoItem}>
                  <Text style={styles.infoLabel}>Last Update</Text>
                  <Text style={styles.infoValue}>
                    {formatTime(lastLocation.timestamp)}
                  </Text>
                </View>

                {lastLocation.speed && (
                  <View style={styles.infoItem}>
                    <Text style={styles.infoLabel}>Speed</Text>
                    <Text style={styles.infoValue}>
                      {Math.round(lastLocation.speed * 2.237)} mph
                    </Text>
                  </View>
                )}
              </>
            )}
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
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
  vehicleSelector: {
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e1e8ed',
  },
  vehicleSelectorContent: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  vehicleTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f8f9fa',
  },
  vehicleTabSelected: {
    backgroundColor: '#3498db',
  },
  vehicleTabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#7f8c8d',
  },
  vehicleTabTextSelected: {
    color: '#ffffff',
  },
  mapContainer: {
    flex: 1,
  },
  webMapPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    margin: 16,
    borderRadius: 12,
    padding: 32,
    borderWidth: 1,
    borderColor: '#e1e8ed',
  },
  webMapTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginTop: 16,
    marginBottom: 8,
  },
  webMapSubtitle: {
    fontSize: 16,
    color: '#7f8c8d',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  locationInfo: {
    backgroundColor: '#f8f9fa',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    width: '100%',
    maxWidth: 300,
  },
  locationTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 12,
  },
  locationCoords: {
    fontSize: 14,
    fontFamily: 'monospace',
    color: '#3498db',
    marginBottom: 8,
  },
  locationTime: {
    fontSize: 12,
    color: '#7f8c8d',
    marginBottom: 4,
  },
  locationSpeed: {
    fontSize: 12,
    color: '#27ae60',
  },
  infoPanel: {
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e1e8ed',
    padding: 20,
  },
  infoPanelHeader: {
    marginBottom: 16,
  },
  infoPanelTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  infoPanelPlate: {
    fontSize: 14,
    color: '#7f8c8d',
    marginTop: 2,
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  infoItem: {
    flex: 1,
    minWidth: '30%',
  },
  infoLabel: {
    fontSize: 12,
    color: '#95a5a6',
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#7f8c8d',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#7f8c8d',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#bdc3c7',
    textAlign: 'center',
  },
});