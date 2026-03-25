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
            <Text style={s.metaIcon}>◎</Text>
            <Text style={s.metaText}>{restaurant.location}</Text>
          </View>
          <View style={s.metaChip}>
            <Text style={s.metaIcon}>◷</Text>
            <Text style={s.metaText}>{restaurant.openingTime} — {restaurant.closingTime}</Text>
          </View>
        </View>
        <MapViewComponent restaurant={restaurant} />
        <TouchableOpacity onPress={openMap} style={{ marginTop: 10 }}>
  <Text style={{ color: '#f43f5e', fontWeight: 'bold' }}>
    Open in Google Maps
  </Text>
</TouchableOpacity>

        {/* About */}
        {restaurant.description ? (
          <View style={s.section}>
            <View style={s.eyebrowRow}>
              <View style={s.eyebrowDash} />
              <Text style={s.eyebrowText}>About</Text>
            </View>
            <Text style={s.description}>{restaurant.description}</Text>
          </View>
        ) : null}

        {/* Info cards */}
        <View style={s.infoGrid}>
          <View style={s.infoCard}>
            <Text style={s.infoCardIcon}>◈</Text>
            <Text style={s.infoCardLabel}>Location</Text>
            <Text style={s.infoCardValue}>{restaurant.location}</Text>
          </View>
          <View style={s.infoCard}>
            <Text style={s.infoCardIcon}>◷</Text>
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
  root: { flex: 1, backgroundColor: '#f5f4f0' },

  imageBand: {
    height: 220, backgroundColor: '#fef2f4',
    justifyContent: 'center', alignItems: 'center', position: 'relative',
  },
  imageLetter: {
    fontSize: 96, fontWeight: '800',
    color: 'rgba(244,63,94,0.15)', letterSpacing: -4,
  },
  hoursPill: {
    position: 'absolute', bottom: 14, right: 16,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: 99, paddingHorizontal: 12, paddingVertical: 6,
    borderWidth: 1, borderColor: '#eef0f4',
  },
  hoursPillText: { fontSize: 12, color: '#64748b', fontWeight: '600' },

  body: { padding: 20 },

  name: {
    fontSize: 28, fontWeight: '800', color: '#0f172a',
    letterSpacing: -0.5, marginBottom: 14,
  },

  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  metaChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#fff', borderRadius: 99,
    paddingHorizontal: 12, paddingVertical: 7,
    borderWidth: 1, borderColor: '#eef0f4',
  },
  metaIcon: { fontSize: 13, color: '#f43f5e', lineHeight: 17 },
  metaText: { fontSize: 13, color: '#64748b', fontWeight: '500' },

  section:    { marginTop: 28 },
  eyebrowRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  eyebrowDash:{ width: 20, height: 2.5, backgroundColor: '#f43f5e', borderRadius: 2 },
  eyebrowText:{ fontSize: 11, fontWeight: '700', color: '#f43f5e', letterSpacing: 0.2, textTransform: 'uppercase' },
  description:{ fontSize: 15, color: '#64748b', lineHeight: 23 },

  infoGrid: { flexDirection: 'row', gap: 12, marginTop: 24 },
  infoCard: {
    flex: 1, backgroundColor: '#fff', borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: '#eef0f4', gap: 6,
  },
  infoCardIcon:  { fontSize: 20, color: '#f43f5e' },
  infoCardLabel: { fontSize: 11, fontWeight: '600', color: '#94a3b8', letterSpacing: 0.1, textTransform: 'uppercase' },
  infoCardValue: { fontSize: 14, fontWeight: '700', color: '#0f172a', lineHeight: 20 },

  reserveBtn: {
    backgroundColor: '#f43f5e', borderRadius: 14,
    paddingVertical: 16, paddingHorizontal: 24,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, marginTop: 32, marginBottom: 40,
    shadowColor: '#f43f5e', shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.28, shadowRadius: 12, elevation: 6,
  },
  reserveBtnText:  { color: '#fff', fontSize: 16, fontWeight: '700' },
  reserveBtnArrow: { color: 'rgba(255,255,255,0.8)', fontSize: 18, lineHeight: 22 },
})