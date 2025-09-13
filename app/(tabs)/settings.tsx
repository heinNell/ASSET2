import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Switch
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { User, Bell, Shield, CircleHelp as HelpCircle, LogOut, FolderSync as Sync, MapPin, ChevronRight, QrCode } from 'lucide-react-native';
import { AuthService } from '../../services/authService';
import { VehicleService } from '../../services/vehicleService';
import { QRCodeGenerator } from '../../components/admin/QRCodeGenerator';

export default function SettingsScreen() {
  const [syncEnabled, setSyncEnabled] = useState(true);
  const [locationEnabled, setLocationEnabled] = useState(true);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [showQRGenerator, setShowQRGenerator] = useState(false);

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            try {
              await AuthService.signOut();
            } catch (error) {
              Alert.alert('Error', 'Failed to sign out');
            }
          },
        },
      ]
    );
  };

  const handleSyncData = async () => {
    try {
      await VehicleService.syncOfflineData();
      Alert.alert('Success', 'Data synchronized successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to sync data');
    }
  };

  if (showQRGenerator) {
    return (
      <QRCodeGenerator onClose={() => setShowQRGenerator(false)} />
    );
  }

  const SettingItem: React.FC<{
    icon: React.ReactNode;
    title: string;
    subtitle?: string;
    onPress?: () => void;
    rightComponent?: React.ReactNode;
    showChevron?: boolean;
  }> = ({ icon, title, subtitle, onPress, rightComponent, showChevron = true }) => (
    <TouchableOpacity style={styles.settingItem} onPress={onPress}>
      <View style={styles.settingLeft}>
        <View style={styles.settingIcon}>{icon}</View>
        <View>
          <Text style={styles.settingTitle}>{title}</Text>
          {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
        </View>
      </View>
      <View style={styles.settingRight}>
        {rightComponent}
        {showChevron && <ChevronRight size={20} color="#bdc3c7" />}
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Settings</Text>
      </View>

      <View style={styles.content}>
        {/* Account Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          <View style={styles.sectionContent}>
            <SettingItem
              icon={<User size={20} color="#3498db" />}
              title="Profile"
              subtitle="Manage your account information"
              onPress={() => Alert.alert('Profile', 'Profile settings coming soon')}
            />
          </View>
        </View>

        {/* App Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>App Settings</Text>
          <View style={styles.sectionContent}>
            <SettingItem
              icon={<Bell size={20} color="#f39c12" />}
              title="Notifications"
              subtitle="Push notifications for important updates"
              rightComponent={
                <Switch
                  value={notificationsEnabled}
                  onValueChange={setNotificationsEnabled}
                  trackColor={{ false: '#e1e8ed', true: '#3498db' }}
                  thumbColor={notificationsEnabled ? '#ffffff' : '#bdc3c7'}
                />
              }
              showChevron={false}
            />
            
            <SettingItem
              icon={<MapPin size={20} color="#e74c3c" />}
              title="Location Services"
              subtitle="Enable GPS tracking for vehicles"
              rightComponent={
                <Switch
                  value={locationEnabled}
                  onValueChange={setLocationEnabled}
                  trackColor={{ false: '#e1e8ed', true: '#3498db' }}
                  thumbColor={locationEnabled ? '#ffffff' : '#bdc3c7'}
                />
              }
              showChevron={false}
            />

            <SettingItem
              icon={<Sync size={20} color="#27ae60" />}
              title="Auto Sync"
              subtitle="Automatically sync data when online"
              rightComponent={
                <Switch
                  value={syncEnabled}
                  onValueChange={setSyncEnabled}
                  trackColor={{ false: '#e1e8ed', true: '#3498db' }}
                  thumbColor={syncEnabled ? '#ffffff' : '#bdc3c7'}
                />
              }
              showChevron={false}
            />

            <SettingItem
              icon={<Sync size={20} color="#3498db" />}
              title="Sync Now"
              subtitle="Manually sync offline data"
              onPress={handleSyncData}
            />
          </View>
        </View>

        {/* Support Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Support</Text>
          <View style={styles.sectionContent}>
            <SettingItem
              icon={<QrCode size={20} color="#3498db" />}
              title="QR Code Management"
              subtitle="Generate and manage vehicle QR codes"
              onPress={() => setShowQRGenerator(true)}
            />
            
            <SettingItem
              icon={<HelpCircle size={20} color="#9b59b6" />}
              title="Help & Support"
              subtitle="FAQs, contact support"
              onPress={() => Alert.alert('Help', 'Support coming soon')}
            />
            
            <SettingItem
              icon={<Shield size={20} color="#34495e" />}
              title="Privacy Policy"
              subtitle="Learn how we protect your data"
              onPress={() => Alert.alert('Privacy', 'Privacy policy coming soon')}
            />
          </View>
        </View>

        {/* Sign Out */}
        <View style={styles.section}>
          <View style={styles.sectionContent}>
            <SettingItem
              icon={<LogOut size={20} color="#e74c3c" />}
              title="Sign Out"
              onPress={handleSignOut}
              showChevron={false}
            />
          </View>
        </View>
      </View>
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
  content: {
    flex: 1,
  },
  section: {
    marginTop: 20,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#7f8c8d',
    textTransform: 'uppercase',
    marginBottom: 8,
    paddingHorizontal: 20,
  },
  sectionContent: {
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#e1e8ed',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f8f9fa',
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f8f9fa',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#2c3e50',
    marginBottom: 2,
  },
  settingSubtitle: {
    fontSize: 12,
    color: '#7f8c8d',
  },
  settingRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});