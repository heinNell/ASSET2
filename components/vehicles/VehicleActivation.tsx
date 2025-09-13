import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { QrCode, Scan, CircleCheck as CheckCircle, CircleAlert as AlertCircle } from 'lucide-react-native';
import { VehicleScanner } from './VehicleScanner';
import { QRService } from '../../services/qrService';
import { Vehicle } from '../../types';

interface Props {
  driverId: string;
  onVehicleActivated: (vehicle: Vehicle, sessionToken: string) => void;
}

export const VehicleActivation: React.FC<Props> = ({ driverId, onVehicleActivated }) => {
  const [showScanner, setShowScanner] = useState(false);
  const [loading, setLoading] = useState(false);
  const [hasActiveSession, setHasActiveSession] = useState(false);
  const [activeVehicleId, setActiveVehicleId] = useState<string | null>(null);

  useEffect(() => {
    checkExistingSession();
  }, []);

  const checkExistingSession = async () => {
    try {
      const session = await QRService.getActiveSession(driverId);
      if (session) {
        setHasActiveSession(true);
        setActiveVehicleId(session.vehicleId);
      }
    } catch (error) {
      console.error('Error checking existing session:', error);
    }
  };

  const handleScanSuccess = async (qrCode: string) => {
    setShowScanner(false);
    setLoading(true);

    try {
      const validation = await QRService.validateQRCode(qrCode, driverId);
      
      if (!validation.isValid || !validation.vehicle) {
        Alert.alert('QR Code Error', validation.error || 'Invalid QR code');
        return;
      }

      // Create vehicle session
      const sessionToken = await QRService.createVehicleSession(
        validation.vehicle.id, 
        driverId
      );

      setHasActiveSession(true);
      setActiveVehicleId(validation.vehicle.id);
      
      Alert.alert(
        'Vehicle Activated',
        `Successfully activated ${validation.vehicle.make} ${validation.vehicle.model} - ${validation.vehicle.licensePlate}`,
        [
          {
            text: 'Continue',
            onPress: () => onVehicleActivated(validation.vehicle!, sessionToken)
          }
        ]
      );
    } catch (error: any) {
      Alert.alert('Activation Error', error.message || 'Failed to activate vehicle');
    } finally {
      setLoading(false);
    }
  };

  const handleEndSession = async () => {
    Alert.alert(
      'End Session',
      'Are you sure you want to end your current vehicle session?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'End Session',
          style: 'destructive',
          onPress: async () => {
            try {
              await QRService.clearSession(driverId);
              setHasActiveSession(false);
              setActiveVehicleId(null);
              Alert.alert('Session Ended', 'Your vehicle session has been terminated');
            } catch (error) {
              Alert.alert('Error', 'Failed to end session');
            }
          }
        }
      ]
    );
  };

  if (showScanner) {
    return (
      <VehicleScanner
        onScanSuccess={handleScanSuccess}
        onCancel={() => setShowScanner(false)}
      />
    );
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3498db" />
          <Text style={styles.loadingText}>Validating QR Code...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {!hasActiveSession ? (
          <>
            <View style={styles.iconContainer}>
              <QrCode size={80} color="#3498db" />
            </View>
            
            <Text style={styles.title}>Vehicle Activation Required</Text>
            <Text style={styles.subtitle}>
              Scan the QR code on your assigned vehicle to begin your shift
            </Text>

            <View style={styles.instructions}>
              <View style={styles.instructionItem}>
                <View style={styles.stepNumber}>
                  <Text style={styles.stepNumberText}>1</Text>
                </View>
                <Text style={styles.instructionText}>
                  Locate the QR code sticker on your vehicle's dashboard
                </Text>
              </View>

              <View style={styles.instructionItem}>
                <View style={styles.stepNumber}>
                  <Text style={styles.stepNumberText}>2</Text>
                </View>
                <Text style={styles.instructionText}>
                  Tap "Scan Vehicle QR Code" below
                </Text>
              </View>

              <View style={styles.instructionItem}>
                <View style={styles.stepNumber}>
                  <Text style={styles.stepNumberText}>3</Text>
                </View>
                <Text style={styles.instructionText}>
                  Point your camera at the QR code until it scans
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.scanButton}
              onPress={() => setShowScanner(true)}
            >
              <Scan size={24} color="#ffffff" />
              <Text style={styles.scanButtonText}>Scan Vehicle QR Code</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <View style={styles.successContainer}>
              <CheckCircle size={80} color="#27ae60" />
              <Text style={styles.successTitle}>Vehicle Session Active</Text>
              <Text style={styles.successSubtitle}>
                Vehicle ID: {activeVehicleId}
              </Text>
            </View>

            <View style={styles.sessionActions}>
              <TouchableOpacity
                style={styles.continueButton}
                onPress={() => {
                  // This would typically navigate to the main vehicle dashboard
                  // For now, we'll just show an alert
                  Alert.alert('Session Active', 'Continue to vehicle operations');
                }}
              >
                <Text style={styles.continueButtonText}>Continue to Operations</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.endSessionButton}
                onPress={handleEndSession}
              >
                <Text style={styles.endSessionButtonText}>End Session</Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        <View style={styles.footer}>
          <AlertCircle size={16} color="#7f8c8d" />
          <Text style={styles.footerText}>
            QR code scanning is required for all vehicle operations
          </Text>
        </View>
      </View>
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
    paddingHorizontal: 24,
    paddingVertical: 40,
    justifyContent: 'center',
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
  iconContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2c3e50',
    textAlign: 'center',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    color: '#7f8c8d',
    textAlign: 'center',
    marginBottom: 40,
    lineHeight: 24,
  },
  instructions: {
    marginBottom: 40,
    gap: 20,
  },
  instructionItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 16,
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#3498db',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepNumberText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  instructionText: {
    flex: 1,
    fontSize: 16,
    color: '#2c3e50',
    lineHeight: 24,
  },
  scanButton: {
    backgroundColor: '#3498db',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 12,
    marginBottom: 32,
  },
  scanButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  successContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#27ae60',
    marginTop: 16,
    marginBottom: 8,
  },
  successSubtitle: {
    fontSize: 16,
    color: '#7f8c8d',
  },
  sessionActions: {
    gap: 16,
    marginBottom: 40,
  },
  continueButton: {
    backgroundColor: '#27ae60',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  continueButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  endSessionButton: {
    borderWidth: 1,
    borderColor: '#e74c3c',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  endSessionButtonText: {
    color: '#e74c3c',
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  footerText: {
    fontSize: 14,
    color: '#7f8c8d',
    textAlign: 'center',
  },
});