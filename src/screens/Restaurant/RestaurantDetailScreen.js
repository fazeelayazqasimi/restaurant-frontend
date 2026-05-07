import React from 'react'
import MapViewComponent from './MapViewComponent'
import { Linking } from 'react-native'
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Platform
} from 'react-native'

export default function RestaurantDetailScreen({ route, navigation }) {
  const { restaurant } = route.params

  const openMap = () => {
    const url = `https://www.google.com/maps?q=${restaurant.latitude},${restaurant.longitude}`
    Linking.openURL(url)
  }

  return (
    <ScrollView style={s.root} showsVerticalScrollIndicator={false}>

      {/* Image band */}
      <View style={s.imageBand}>
        <Text style={s.imageLetter}>{restaurant.name?.charAt(0) ?? 'R'}</Text>
        <View style={s.hoursPill}>
          <Text style={s.hoursPillText}>{restaurant.openingTime} — {restaurant.closingTime}</Text>
        </View>
      </View>

      <View style={s.body}>

        <Text style={s.name}>{restaurant.name}</Text>

        {/* Meta chips */}
        <View style={s.metaRow}>
          <View style={s.metaChip}>
            <Text style={s.metaText}>{restaurant.location}</Text>
          </View>
          <View style={s.metaChip}>
            <Text style={s.metaText}>{restaurant.openingTime} — {restaurant.closingTime}</Text>
          </View>
        </View>

        {/* Map */}
        <MapViewComponent restaurant={restaurant} />
        <TouchableOpacity onPress={openMap} style={s.mapLink}>
          <Text style={s.mapLinkText}>Open in Google Maps</Text>
        </TouchableOpacity>

        {/* About */}
        {restaurant.description ? (
          <View style={s.section}>
            <Text style={s.sectionLabel}>About</Text>
            <Text style={s.description}>{restaurant.description}</Text>
          </View>
        ) : null}

        {/* Info cards */}
        <View style={s.infoGrid}>
          <View style={s.infoCard}>
            <Text style={s.infoCardLabel}>Location</Text>
            <Text style={s.infoCardValue}>{restaurant.location}</Text>
          </View>
          <View style={s.infoCard}>
            <Text style={s.infoCardLabel}>Hours</Text>
            <Text style={s.infoCardValue}>{restaurant.openingTime}{'\n'}{restaurant.closingTime}</Text>
          </View>
        </View>

        {/* Reserve button */}
        <TouchableOpacity
          style={s.reserveBtn}
          activeOpacity={0.87}
          onPress={() => navigation.navigate('Reservation', { restaurant })}
        >
          <Text style={s.reserveBtnText}>Reserve a Table</Text>
          <Text style={s.reserveBtnArrow}>→</Text>
        </TouchableOpacity>

      </View>
    </ScrollView>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#1a1a1a' },

  imageBand: {
    height: 220,
    backgroundColor: '#242424',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    borderBottomWidth: 1,
    borderBottomColor: '#2e2e2e',
  },
  imageLetter: {
    fontSize: 96,
    fontWeight: '800',
    color: 'rgba(240,78,55,0.18)',
    letterSpacing: -4,
  },
  hoursPill: {
    position: 'absolute', bottom: 14, right: 16,
    backgroundColor: '#2e2e2e',
    borderRadius: 99, paddingHorizontal: 12, paddingVertical: 6,
    borderWidth: 1, borderColor: '#383838',
  },
  hoursPillText: { fontSize: 12, color: '#aaaaaa', fontWeight: '600' },

  body: { padding: 20 },

  name: {
    fontSize: 28, fontWeight: '800', color: '#ffffff',
    letterSpacing: -0.5, marginBottom: 14,
  },

  metaRow:  { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  metaChip: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#242424', borderRadius: 99,
    paddingHorizontal: 14, paddingVertical: 8,
    borderWidth: 1, borderColor: '#2e2e2e',
  },
  metaText: { fontSize: 13, color: '#888888', fontWeight: '500' },

  mapLink:     { marginTop: 10, marginBottom: 4 },
  mapLinkText: { color: '#f04e37', fontWeight: '700', fontSize: 14 },

  section:      { marginTop: 28 },
  sectionLabel: {
    fontSize: 11, fontWeight: '700', color: '#f04e37',
    letterSpacing: 1.2, textTransform: 'uppercase', marginBottom: 12,
  },
  description: { fontSize: 15, color: '#888888', lineHeight: 23 },

  infoGrid: { flexDirection: 'row', gap: 12, marginTop: 24 },
  infoCard: {
    flex: 1, backgroundColor: '#242424', borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: '#2e2e2e', gap: 8,
  },
  infoCardLabel: {
    fontSize: 11, fontWeight: '600', color: '#f04e37',
    letterSpacing: 1.0, textTransform: 'uppercase',
  },
  infoCardValue: { fontSize: 14, fontWeight: '700', color: '#ffffff', lineHeight: 20 },

  reserveBtn: {
    backgroundColor: '#f04e37',
    borderRadius: 12, paddingVertical: 17, paddingHorizontal: 24,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, marginTop: 32, marginBottom: 40,
  },
  reserveBtnText:  { color: '#ffffff', fontSize: 16, fontWeight: '700' },
  reserveBtnArrow: { color: 'rgba(255,255,255,0.7)', fontSize: 18, lineHeight: 22 },
})