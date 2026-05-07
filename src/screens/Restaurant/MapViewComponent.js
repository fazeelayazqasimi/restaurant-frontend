import React from 'react'
import { StyleSheet } from 'react-native'
import MapView, { Marker } from 'react-native-maps'

export default function MapViewComponent({ restaurant }) {
  const latitude  = restaurant?.latitude  || 24.8607
  const longitude = restaurant?.longitude || 67.0011

  return (
    <MapView
      style={s.map}
      initialRegion={{
        latitude,
        longitude,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      }}
    >
      <Marker
        coordinate={{ latitude, longitude }}
        title={restaurant?.name}
        description={restaurant?.location}
      />
    </MapView>
  )
}

const s = StyleSheet.create({
  map: {
    width: '100%',
    height: 200,
    borderRadius: 14,
    marginTop: 16,
    overflow: 'hidden',
  },
})