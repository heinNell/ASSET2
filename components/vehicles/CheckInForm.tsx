import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator
} from 'react-native';
import { Camera } from 'expo-camera';
import { LocationService } from '../../services/locationService';
import { VehicleService } from '../../services/vehicleService';
import { Vehicle, CheckInOut } from '../../types';
import { PhotoCapture } from './PhotoCapture';

interface Props {
  vehicle: Vehicle;
  driverId: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export const CheckInForm: React.FC<Props> = ({ vehicle, driverId, onSuccess, onCancel }) => {
  const [mileage, setMileage] = useState('');
  const [fuelLevel, setFuelLevel] = useState('');
  const [notes, setNotes] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [showCamera, setShowCamera] = useState(false);

  const handleSubmit = async () => {
    if (!mileage) {
      Alert.alert('Error', 'Please enter the current mileage');
      return;
    }

    setLoading(true);
    try {
      const location = await LocationService.getCurrentLocation();
      if (!location) {
        Alert.alert('Error', 'Unable to get current location');
        return;
      }

      const checkInData: Omit<CheckInOut, 'id'> = {
        vehicleId: vehicle.id,
        driverId,
        type: 'check-in',
        timestamp: new Date(),
        location: {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        },
        mileage: parseInt(mileage),
        fuelLevel: fuelLevel ? parseFloat(fuelLevel) : undefined,
        photos,
        notes: notes.trim() || undefined,
      };

      await VehicleService.checkInVehicle(checkInData);
      
      // Start location tracking
      await LocationService.startTracking(vehicle.id, driverId);
      
      Alert.alert('Success', 'Vehicle checked in successfully');
      onSuccess();
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to check in vehicle');
    } finally {
      setLoading(false);
    }
  };

  const handlePhotoTaken = (photoUri: string) => {
    setPhotos(prev => [...prev, photoUri]);
    setShowCamera(false);
  };

  const removePhoto = (index: number) => {
    setPhotos(prev => prev.filter((_, i) => i !== index));
  };

  if (showCamera) {
    return (
      <PhotoCapture
        onPhotoTaken={handlePhotoTaken}
        onCancel={() => setShowCamera(false)}
      />
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>Check In Vehicle</Text>
          <Text style={styles.vehicleInfo}>
            {vehicle.make} {vehicle.model} - {vehicle.licensePlate}
          </Text>
        </View>

        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Current Mileage *</Text>
            <TextInput
              style={styles.input}
              value={mileage}
              onChangeText={setMileage}
              placeholder="Enter current mileage"
              keyboardType="numeric"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Fuel Level (%)</Text>
            <TextInput
              style={styles.input}
              value={fuelLevel}
              onChangeText={setFuelLevel}
              placeholder="Enter fuel percentage (optional)"
              keyboardType="numeric"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Notes</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={notes}
              onChangeText={setNotes}
              placeholder="Any observations or issues..."
              multiline
              numberOfLines={3}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Photos ({photos.length})</Text>
            <TouchableOpacity
              style={styles.photoButton}
              onPress={() => setShowCamera(true)}
            >
              <Text style={styles.photoButtonText}>Take Photo</Text>
            </TouchableOpacity>
            
            {photos.length > 0 && (
              <ScrollView horizontal style={styles.photoPreview}>
                {photos.map((photo, index) => (
                  <TouchableOpacity
                    key={index}
                    style={styles.photoItem}
                    onPress={() => removePhoto(index)}
                  >
                    <Text style={styles.removePhoto}>×</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>
        </View>
      </ScrollView>

      <View style={styles.actions}>
        <TouchableOpacity style={styles.cancelButton} onPress={onCancel}>
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={styles.submitButton}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.submitText}>Check In</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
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
    borderBottomWidth: 1,
    borderBottomColor: '#e1e8ed',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 4,
  },
  vehicleInfo: {
    fontSize: 16,
    color: '#7f8c8d',
  },
  form: {
    padding: 20,
    gap: 20,
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
  },
  input: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e1e8ed',
    fontSize: 16,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  photoButton: {
    backgroundColor: '#3498db',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  photoButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  photoPreview: {
    marginTop: 8,
  },
  photoItem: {
    width: 60,
    height: 60,
    backgroundColor: '#bdc3c7',
    borderRadius: 8,
    marginRight: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  removePhoto: {
    fontSize: 24,
    color: '#e74c3c',
    fontWeight: 'bold',
  },
  actions: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e1e8ed',
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e1e8ed',
  },
  cancelText: {
    color: '#7f8c8d',
    fontSize: 16,
    fontWeight: '600',
  },
  submitButton: {
    flex: 1,
    backgroundColor: '#27ae60',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  submitText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});