import React from 'react'
import { View, StyleSheet } from 'react-native'
import MapView, { Marker } from 'react-native-maps'

export default function MapViewComponent({ restaurant }) {
  return (
    <View style={styles.mapContainer}>
      <MapView
        style={styles.map}
        initialRegion={{
          latitude: restaurant.latitude || 24.8607,
          longitude: restaurant.longitude || 67.0011,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        }}
      >
        <Marker
          coordinate={{
            latitude: restaurant.latitude || 24.8607,
            longitude: restaurant.longitude || 67.0011,
          }}
          title={restaurant.name}
        />
      </MapView>
    </View>
  )
}

const styles = StyleSheet.create({
  mapContainer: {
    height: 200,
    borderRadius: 16,
    overflow: 'hidden',
    marginTop: 16,
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
})