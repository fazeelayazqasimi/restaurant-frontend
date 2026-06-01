import React from 'react'
import { View, Text, StyleSheet } from 'react-native'

export default function MapViewComponent({ restaurant }) {
  return (
    <View style={s.container}>
      <Text style={s.text}>📍 {restaurant?.location || 'Location unavailable'}</Text>
    </View>
  )
}

const s = StyleSheet.create({
  container: {
    height: 200,
    backgroundColor: '#1a2535',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
  },
  text: {
    color: '#f0ede8',
    fontSize: 14,
    fontWeight: '600',
  },
})