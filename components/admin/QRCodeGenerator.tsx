import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import QRCode from 'react-native-qrcode-svg';
import { Download, RefreshCw } from 'lucide-react-native';
import { Vehicle } from '../../types';
import { QRService } from '../../services/qrService';
import { VehicleService } from '../../services/vehicleService';

interface Props {
  onClose: () => void;
}

export const QRCodeGenerator: React.FC<Props> = ({ onClose }) => {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [generatingFor, setGeneratingFor] = useState<string | null>(null);

  React.useEffect(() => {
    loadVehicles();
  }, []);

  const loadVehicles = async () => {
    try {
      const vehicleData = await VehicleService.getAllVehicles();
      setVehicles(vehicleData);
    } catch (error) {
      Alert.alert('Error', 'Failed to load vehicles');
    } finally {
      setLoading(false);
    }
  };

  const generateQRCode = async (vehicle: Vehicle) => {
    setGeneratingFor(vehicle.id);
    try {
      await QRService.generateVehicleQRCode(vehicle);
      Alert.alert('Success', `QR code generated for ${vehicle.licensePlate}`);
      loadVehicles(); // Refresh to show updated status
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to generate QR code');
    } finally {
      setGeneratingFor(null);
    }
  };

  const renderVehicle = (vehicle: Vehicle) => {
    const qrData = vehicle.qrCode ? JSON.parse(vehicle.qrCode) : null;
    
    return (
      <View key={vehicle.id} style={styles.vehicleCard}>
        <View style={styles.vehicleHeader}>
          <View>
            <Text style={styles.vehicleTitle}>
              {vehicle.make} {vehicle.model}
            </Text>
            <Text style={styles.vehiclePlate}>{vehicle.licensePlate}</Text>
          </View>
          
          {vehicle.qrCodeGenerated && qrData ? (
            <View style={styles.qrContainer}>
              <QRCode
                value={vehicle.qrCode}
                size={100}
                color="#000000"
                backgroundColor="#ffffff"
              />
            </View>
          ) : (
            <View style={styles.noQRContainer}>
              <Text style={styles.noQRText}>No QR Code</Text>
            </View>
          )}
        </View>

        <View style={styles.vehicleActions}>
          <TouchableOpacity
            style={[
              styles.generateButton,
              vehicle.qrCodeGenerated && styles.regenerateButton
            ]}
            onPress={() => generateQRCode(vehicle)}
            disabled={generatingFor === vehicle.id}
          >
            {generatingFor === vehicle.id ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <>
                <RefreshCw size={16} color="#ffffff" />
                <Text style={styles.generateButtonText}>
                  {vehicle.qrCodeGenerated ? 'Regenerate' : 'Generate QR'}
                </Text>
              </>
            )}
          </TouchableOpacity>

          {vehicle.qrCodePath && (
            <TouchableOpacity style={styles.downloadButton}>
              <Download size={16} color="#3498db" />
              <Text style={styles.downloadButtonText}>Download</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3498db" />
          <Text style={styles.loadingText}>Loading vehicles...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>QR Code Generator</Text>
        <TouchableOpacity style={styles.closeButton} onPress={onClose}>
          <Text style={styles.closeButtonText}>Close</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        <Text style={styles.description}>
          Generate unique QR codes for each vehicle. Drivers must scan these codes 
          before accessing vehicle operations.
        </Text>

        {vehicles.map(renderVehicle)}
      </ScrollView>
    </SafeAreaView>
  );
};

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
  closeButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  closeButtonText: {
    color: '#3498db',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  loadingText: {
    fontSize: 16,
    color: '#7f8c8d',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
    gap: 16,
  },
  description: {
    fontSize: 14,
    color: '#7f8c8d',
    lineHeight: 20,
    marginBottom: 16,
    textAlign: 'center',
  },
  vehicleCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e1e8ed',
  },
  vehicleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  vehicleTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
  },
  vehiclePlate: {
    fontSize: 14,
    color: '#7f8c8d',
    marginTop: 2,
  },
  qrContainer: {
    padding: 8,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
  },
  noQRContainer: {
    width: 100,
    height: 100,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e1e8ed',
    borderStyle: 'dashed',
  },
  noQRText: {
    fontSize: 12,
    color: '#bdc3c7',
    textAlign: 'center',
  },
  vehicleActions: {
    flexDirection: 'row',
    gap: 12,
  },
  generateButton: {
    flex: 1,
    backgroundColor: '#27ae60',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
    gap: 8,
  },
  regenerateButton: {
    backgroundColor: '#f39c12',
  },
  generateButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  downloadButton: {
    backgroundColor: '#ffffff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#3498db',
    gap: 6,
  },
  downloadButtonText: {
    color: '#3498db',
    fontSize: 14,
    fontWeight: '600',
  },
});