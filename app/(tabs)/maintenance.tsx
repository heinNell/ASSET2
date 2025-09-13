import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Alert,
  RefreshControl
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Wrench, Calendar, TriangleAlert as AlertTriangle, CircleCheck as CheckCircle, Clock } from 'lucide-react-native';
import { MaintenanceRecord, Vehicle } from '../../types';
import { VehicleService } from '../../services/vehicleService';

export default function MaintenanceScreen() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [maintenanceRecords, setMaintenanceRecords] = useState<MaintenanceRecord[]>([]);
  const [selectedTab, setSelectedTab] = useState<'scheduled' | 'overdue' | 'completed'>('scheduled');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const vehicleData = await VehicleService.getAllVehicles();
      setVehicles(vehicleData);
      
      // Mock maintenance data - in production, this would come from Firestore
      const mockMaintenanceRecords: MaintenanceRecord[] = [
        {
          id: '1',
          vehicleId: vehicleData[0]?.id || '1',
          type: 'scheduled',
          description: 'Oil Change & Filter',
          scheduledDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
          status: 'scheduled',
          createdAt: new Date(),
        },
        {
          id: '2',
          vehicleId: vehicleData[0]?.id || '1',
          type: 'inspection',
          description: 'Annual Safety Inspection',
          scheduledDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago (overdue)
          status: 'scheduled',
          createdAt: new Date(),
        },
        {
          id: '3',
          vehicleId: vehicleData[1]?.id || '2',
          type: 'repair',
          description: 'Brake Pad Replacement',
          scheduledDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
          completedDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
          status: 'completed',
          cost: 250,
          technician: 'Mike Johnson',
          createdAt: new Date(),
        },
      ];
      
      setMaintenanceRecords(mockMaintenanceRecords);
    } catch (error) {
      Alert.alert('Error', 'Failed to load maintenance data');
    } finally {
      setLoading(false);
    }
  };

  const getFilteredRecords = () => {
    const now = new Date();
    
    switch (selectedTab) {
      case 'scheduled':
        return maintenanceRecords.filter(
          record => record.status === 'scheduled' && record.scheduledDate > now
        );
      case 'overdue':
        return maintenanceRecords.filter(
          record => record.status === 'scheduled' && record.scheduledDate <= now
        );
      case 'completed':
        return maintenanceRecords.filter(record => record.status === 'completed');
      default:
        return [];
    }
  };

  const getVehicleInfo = (vehicleId: string) => {
    const vehicle = vehicles.find(v => v.id === vehicleId);
    return vehicle ? `${vehicle.make} ${vehicle.model} - ${vehicle.licensePlate}` : 'Unknown Vehicle';
  };

  const getStatusIcon = (type: MaintenanceRecord['type'], status: MaintenanceRecord['status'], scheduledDate: Date) => {
    if (status === 'completed') {
      return <CheckCircle size={20} color="#27ae60" />;
    }
    
    if (status === 'scheduled' && scheduledDate <= new Date()) {
      return <AlertTriangle size={20} color="#e74c3c" />;
    }
    
    switch (type) {
      case 'scheduled':
        return <Calendar size={20} color="#3498db" />;
      case 'repair':
        return <Wrench size={20} color="#f39c12" />;
      case 'inspection':
        return <CheckCircle size={20} color="#9b59b6" />;
      default:
        return <Clock size={20} color="#7f8c8d" />;
    }
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString([], { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric' 
    });
  };

  const renderMaintenanceRecord = ({ item }: { item: MaintenanceRecord }) => (
    <TouchableOpacity style={styles.recordCard}>
      <View style={styles.recordHeader}>
        <View style={styles.recordIcon}>
          {getStatusIcon(item.type, item.status, item.scheduledDate)}
        </View>
        <View style={styles.recordInfo}>
          <Text style={styles.recordTitle}>{item.description}</Text>
          <Text style={styles.recordVehicle}>{getVehicleInfo(item.vehicleId)}</Text>
        </View>
        <View style={styles.recordDate}>
          <Text style={styles.recordDateText}>
            {item.status === 'completed' && item.completedDate
              ? formatDate(item.completedDate)
              : formatDate(item.scheduledDate)
            }
          </Text>
          {item.cost && (
            <Text style={styles.recordCost}>${item.cost}</Text>
          )}
        </View>
      </View>
      
      {item.technician && (
        <Text style={styles.recordTechnician}>Technician: {item.technician}</Text>
      )}
    </TouchableOpacity>
  );

  const getTabCount = (tab: 'scheduled' | 'overdue' | 'completed') => {
    return getFilteredRecords().length;
  };

  const getOverdueCount = () => {
    const now = new Date();
    return maintenanceRecords.filter(
      record => record.status === 'scheduled' && record.scheduledDate <= now
    ).length;
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Maintenance</Text>
        {getOverdueCount() > 0 && (
          <View style={styles.overdueAlert}>
            <AlertTriangle size={16} color="#e74c3c" />
            <Text style={styles.overdueText}>{getOverdueCount()} Overdue</Text>
          </View>
        )}
      </View>

      {/* Tabs */}
      <View style={styles.tabBar}>
        {(['scheduled', 'overdue', 'completed'] as const).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, selectedTab === tab && styles.tabSelected]}
            onPress={() => setSelectedTab(tab)}
          >
            <Text style={[styles.tabText, selectedTab === tab && styles.tabTextSelected]}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </Text>
            {selectedTab === tab && getTabCount(tab) > 0 && (
              <View style={styles.tabBadge}>
                <Text style={styles.tabBadgeText}>{getTabCount(tab)}</Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>

      {/* Content */}
      <FlatList
        data={getFilteredRecords()}
        renderItem={renderMaintenanceRecord}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={loadData} />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Wrench size={48} color="#bdc3c7" />
            <Text style={styles.emptyTitle}>
              No {selectedTab} maintenance
            </Text>
            <Text style={styles.emptyText}>
              {selectedTab === 'scheduled' 
                ? 'All maintenance is up to date'
                : selectedTab === 'overdue'
                ? 'No overdue maintenance items'
                : 'No completed maintenance records'
              }
            </Text>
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
  overdueAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffebee',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 4,
  },
  overdueText: {
    color: '#e74c3c',
    fontSize: 12,
    fontWeight: '600',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e1e8ed',
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  tabSelected: {
    borderBottomWidth: 2,
    borderBottomColor: '#3498db',
  },
  tabText: {
    fontSize: 16,
    color: '#7f8c8d',
  },
  tabTextSelected: {
    color: '#3498db',
    fontWeight: '600',
  },
  tabBadge: {
    backgroundColor: '#3498db',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    minWidth: 20,
  },
  tabBadgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  list: {
    padding: 16,
    gap: 12,
  },
  recordCard: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e1e8ed',
  },
  recordHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  recordIcon: {
    marginRight: 12,
  },
  recordInfo: {
    flex: 1,
  },
  recordTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 2,
  },
  recordVehicle: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  recordDate: {
    alignItems: 'flex-end',
  },
  recordDateText: {
    fontSize: 14,
    color: '#2c3e50',
    fontWeight: '500',
  },
  recordCost: {
    fontSize: 12,
    color: '#27ae60',
    marginTop: 2,
  },
  recordTechnician: {
    fontSize: 12,
    color: '#95a5a6',
    marginTop: 8,
    marginLeft: 32,
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: 80,
    paddingHorizontal: 40,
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