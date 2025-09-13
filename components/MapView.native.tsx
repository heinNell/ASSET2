// components/MapView.native.tsx
import React from 'react';
import MapView, { Marker } from 'react-native-maps';

export default function NativeMapView({ markers }) {
  return (
    <MapView style={{ flex: 1 }}>
      {markers.map((m, i) => (
        <Marker key={i} coordinate={m.coordinate} title={m.title} />
      ))}
    </MapView>
  );
}
