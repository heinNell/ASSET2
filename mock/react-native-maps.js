import React from 'react';
import { View, Text } from 'react-native';

// Mock MapView component for web
const MapView = ({ children, style, ...props }) => (
  <View style={[{ backgroundColor: '#e0e0e0', justifyContent: 'center', alignItems: 'center' }, style]}>
    <Text style={{ color: '#666', fontSize: 16 }}>Map View (Web)</Text>
    {children}
  </View>
);

// Mock Marker component for web
const Marker = ({ coordinate, title, description, ...props }) => (
  <View style={{ position: 'absolute', width: 10, height: 10, backgroundColor: 'red', borderRadius: 5 }}>
    <Text style={{ fontSize: 10, color: 'black' }}>{title}</Text>
  </View>
);

// Mock PROVIDER_GOOGLE constant
const PROVIDER_GOOGLE = 'google';

// Export all components that react-native-maps normally provides
export default MapView;
export { MapView, Marker, PROVIDER_GOOGLE };