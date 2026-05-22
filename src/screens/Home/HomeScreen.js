import React, { useState, useEffect, useRef } from 'react'
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator, RefreshControl,
  TextInput, StatusBar, Platform, ScrollView,
  Dimensions, Image, Animated,
} from 'react-native'
import api from '../../services/api'

const { width: SW, height: SH } = Dimensions.get('window')

const C = {
  bg:          '#000000',
  bgCard:      '#111111',
  bgInput:     '#141414',
  bgSheet:     '#0d0d0d',
  border:      '#1e1e1e',
  accent:      '#f04e37',
  slotBlue:    '#f04e37',
  white:       '#ffffff',
  textPrimary: '#f0ede8',
  textSecond:  '#8a8580',
  textThird:   '#3a3734',
  mapBg:       '#1a2535',
}

const FEATURED = [
  { id: 'f1', label: 'Guides',       title: 'The My Table Guide to\nDate Night',    sub: 'Every romance, new or old, comfortable or awkward, is tested.',      img: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=700&q=80' },
  { id: 'f2', label: 'Trending',     title: 'Patio Season\nIs Here',                sub: 'Prime outdoor dining. Book before it fills up.',                      img: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=700&q=80' },
  { id: 'f3', label: 'New Openings', title: 'Fresh Tables\nThis Week',              sub: 'The newest restaurants worth your time right now.',                   img: 'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=700&q=80' },
]

const FILTERS = ['All', 'Fine Dining', 'Casual', 'Brunch', 'Rooftop', 'Italian', 'Asian', 'Steakhouse']

const THUMB_IMGS = [
  'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600&q=80',
  'https://images.unsplash.com/photo-1544148103-0773bf10d330?w=600&q=80',
  'https://images.unsplash.com/photo-1592417817098-8fd3d9eb14a5?w=600&q=80',
  'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=600&q=80',
  'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=600&q=80',
  'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=600&q=80',
]

const TOASTS = [
  'Bhook lagi hee? Table book karo abhi.',
  'Table nahi mil raha? Hum hain na.',
  'Ghar ka khana khaya toh khaya, ab kuch fancy karo.',
  'Aaj ka plan: Khaana. Location: Tum decide karo.',
  'Sirf scroll mat karo, kuch book bhi karo!',
  'Pehle table, phir baaki sab.',
  'Hungry or just bored? Either way, book a table.',
  'Kal ka plan aaj bana lo. Tables bhar jaati hain.',
]

function getThumb(id) {
  return THUMB_IMGS[parseInt(id, 10) % THUMB_IMGS.length]
    || 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&q=80'
}

function generateTimeSlots(openingTime, closingTime) {
  try {
    const parseAny = (raw) => {
      if (!raw) return null
      raw = raw.trim()
      const upper = raw.toUpperCase()
      const isPM  = upper.includes('PM')
      const isAM  = upper.includes('AM')
      const clean = raw.replace(/AM|PM/gi, '').trim()
      const [hStr, mStr] = clean.split(':')
      let h = parseInt(hStr, 10)
      const m = parseInt(mStr || '0', 10)
      if (isPM && h !== 12) h += 12
      if (isAM && h === 12) h = 0
      return h * 60 + m
    }
    const startMin = parseAny(openingTime)
    const endMin   = parseAny(closingTime)
    if (startMin === null || endMin === null) return []
    const slots = []
    const effectiveEnd = endMin <= startMin ? endMin + 24 * 60 : endMin
    for (let t = startMin; t <= effectiveEnd; t += 30) {
      const h  = Math.floor(t / 60) % 24
      const m  = t % 60
      const hh = h % 12 || 12
      const ap = h < 12 ? 'AM' : 'PM'
      slots.push(`${hh}:${String(m).padStart(2, '0')} ${ap}`)
    }
    return slots
  } catch {
    return ['5:00 PM', '5:15 PM', '5:30 PM', '5:45 PM', '6:00 PM']
  }
}

/* ─── Funny Toast ─────────────────────────────────────────────────────────── */
function FunnyToast({ msg, visible }) {
  const translateY = useRef(new Animated.Value(80)).current
  const opacity    = useRef(new Animated.Value(0)).current
  useEffect(() => {
    if (visible && msg) {
      Animated.parallel([
        Animated.spring(translateY, { toValue: 0,  useNativeDriver: true, tension: 70, friction: 10 }),
        Animated.timing(opacity,    { toValue: 1,  duration: 220, useNativeDriver: true }),
      ]).start()
    } else {
      Animated.parallel([
        Animated.timing(translateY, { toValue: 80, duration: 260, useNativeDriver: true }),
        Animated.timing(opacity,    { toValue: 0,  duration: 220, useNativeDriver: true }),
      ]).start()
    }
  }, [visible, msg])
  return (
    <Animated.View style={[toastSt.wrap, { opacity, transform: [{ translateY }] }]} pointerEvents="none">
      <View style={toastSt.pill}><Text style={toastSt.text}>{msg}</Text></View>
    </Animated.View>
  )
}
const toastSt = StyleSheet.create({
  wrap: { position: 'absolute', bottom: 24, left: 20, right: 20, alignItems: 'center', zIndex: 999 },
  pill: {
    backgroundColor: '#1c1c1c', borderRadius: 20, borderWidth: 1, borderColor: '#2a2a2a',
    paddingHorizontal: 18, paddingVertical: 11, maxWidth: SW - 40,
  },
  text: { color: C.textPrimary, fontSize: 13, fontWeight: '600', textAlign: 'center', lineHeight: 19 },
})

/* ─── Map Placeholder — API purchase ke baad real map ayega ──────────────── */
function MapPlaceholder({ children }) {
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: C.mapBg, justifyContent: 'center', alignItems: 'center' }]}>

      {/* Decorative fake road lines using Views */}
      <View style={phSt.roadH1} />
      <View style={phSt.roadH2} />
      <View style={phSt.roadV1} />
      <View style={phSt.roadV2} />

      {/* Grid overlay */}
      <View style={phSt.gridOverlay} />

      {/* Center card */}
      <View style={phSt.card}>
        {/* Map pin icon — hand drawn */}
        <View style={phSt.mapIconWrap}>
          <View style={phSt.mapIconCircle} />
          <View style={phSt.mapIconDot} />
          <View style={phSt.mapIconTail} />
        </View>
        <Text style={phSt.title}>Map coming soon</Text>
        <Text style={phSt.sub}>API integration ke baad{'\n'}yahan live map ayega</Text>
      </View>

      {/* All overlays (search bar, filters, location btn, bottom sheet) */}
      {children}
    </View>
  )
}

const phSt = StyleSheet.create({
  /* Fake road lines */
  roadH1: {
    position: 'absolute', left: 0, right: 0,
    top: '45%', height: 6,
    backgroundColor: '#243447', opacity: 0.8,
  },
  roadH2: {
    position: 'absolute', left: 0, right: 0,
    top: '28%', height: 3,
    backgroundColor: '#1e3040', opacity: 0.6,
  },
  roadV1: {
    position: 'absolute', top: 0, bottom: 0,
    left: '30%', width: 4,
    backgroundColor: '#243447', opacity: 0.7,
  },
  roadV2: {
    position: 'absolute', top: 0, bottom: 0,
    left: '68%', width: 2.5,
    backgroundColor: '#1e3040', opacity: 0.5,
  },
  gridOverlay: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.06,
    backgroundColor: 'transparent',
    borderWidth: 0,
  },

  /* Center message card */
  card: {
    backgroundColor: 'rgba(0,0,0,0.76)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    paddingHorizontal: 24,
    paddingVertical: 20,
    alignItems: 'center',
    maxWidth: 210,
    zIndex: 2,
  },

  /* Map pin icon */
  mapIconWrap: { alignItems: 'center', marginBottom: 12, width: 32, height: 38 },
  mapIconCircle: {
    width: 28, height: 28, borderRadius: 14,
    borderWidth: 2.5, borderColor: C.accent,
    backgroundColor: 'rgba(240,78,55,0.15)',
  },
  mapIconDot: {
    position: 'absolute', top: 9, left: 9,
    width: 10, height: 10, borderRadius: 5,
    backgroundColor: C.accent,
  },
  mapIconTail: {
    width: 0, height: 0,
    borderLeftWidth: 5, borderRightWidth: 5, borderTopWidth: 9,
    borderLeftColor: 'transparent', borderRightColor: 'transparent',
    borderTopColor: C.accent,
    marginTop: -1,
  },

  title: {
    fontSize: 14, fontWeight: '700',
    color: C.textPrimary, marginBottom: 6,
    letterSpacing: -0.2,
  },
  sub: {
    fontSize: 12, color: C.textSecond,
    textAlign: 'center', lineHeight: 18,
  },
})

/* ─── Map Section ─────────────────────────────────────────────────────────── */
function MapSection({ restaurants, onMarkerPress, onViewPress, restaurantCount }) {

  const MapContent = ({ children }) => {

    /* ── WEB ── */
    if (Platform.OS === 'web') {
      // Uncomment the iframe below once you have a Google Maps Embed API key
      // and replace YOUR_API_KEY with the actual key:
      //
      // return (
      //   <View style={StyleSheet.absoluteFill}>
      //     <iframe
      //       title="restaurants-map"
      //       width="100%" height="100%"
      //       frameBorder="0"
      //       style={{
      //         border: 0, width: '100%', height: '100%',
      //         filter: 'invert(85%) hue-rotate(180deg) saturate(0.55) brightness(0.8)',
      //       }}
      //       referrerPolicy="no-referrer-when-downgrade"
      //       src="https://www.google.com/maps/embed/v1/search?key=YOUR_API_KEY&q=restaurants+in+Karachi"
      //       allowFullScreen
      //     />
      //     {children}
      //   </View>
      // )

      // Placeholder until API key is purchased:
      return <MapPlaceholder>{children}</MapPlaceholder>
    }

    /* ── NATIVE ── */
    let MapView, Marker, PROVIDER_GOOGLE
    try {
      const RNMaps    = require('react-native-maps')
      MapView         = RNMaps.default
      Marker          = RNMaps.Marker
      PROVIDER_GOOGLE = RNMaps.PROVIDER_GOOGLE
    } catch {
      // react-native-maps not installed or API key missing — show placeholder
      return <MapPlaceholder>{children}</MapPlaceholder>
    }

    // Also guard: if no API key is configured, PROVIDER_GOOGLE will fail silently.
    // Wrap in try/catch at render level too.
    const DARK_STYLE = [
      { elementType: 'geometry',           stylers: [{ color: '#1a2535' }] },
      { elementType: 'labels.text.fill',   stylers: [{ color: '#6b7a8d' }] },
      { elementType: 'labels.text.stroke', stylers: [{ color: '#1a2535' }] },
      { featureType: 'road',         elementType: 'geometry', stylers: [{ color: '#243447' }] },
      { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#2d4a6b' }] },
      { featureType: 'water',        elementType: 'geometry', stylers: [{ color: '#0d1f2d' }] },
      { featureType: 'poi',          elementType: 'geometry', stylers: [{ color: '#1e3040' }] },
      { featureType: 'landscape',    elementType: 'geometry', stylers: [{ color: '#1a2d3d' }] },
    ]
    const region = { latitude: 24.8607, longitude: 67.0011, latitudeDelta: 0.05, longitudeDelta: 0.05 }

    try {
      return (
        <>
          <MapView
            provider={PROVIDER_GOOGLE}
            style={StyleSheet.absoluteFill}
            initialRegion={region}
            customMapStyle={DARK_STYLE}
            showsUserLocation
            showsMyLocationButton={false}
            showsCompass={false}
          >
            {restaurants.map((r, i) => (
              <Marker
                key={r.id}
                coordinate={{
                  latitude:  r.latitude  || region.latitude  + (i % 5 - 2) * 0.008,
                  longitude: r.longitude || region.longitude + (i % 3 - 1) * 0.010,
                }}
                onPress={() => onMarkerPress(r)}
              >
                <View style={mapSt.pinWrap}>
                  <View style={mapSt.pinCircle} />
                  <View style={mapSt.pinTail} />
                </View>
              </Marker>
            ))}
          </MapView>
          {children}
        </>
      )
    } catch {
      return <MapPlaceholder>{children}</MapPlaceholder>
    }
  }

  /* Overlays — rendered as {children} inside MapContent / MapPlaceholder */
  const overlays = (
    <>
      {/* ── TOP: Search bar + filter pills ── */}
      <View style={mapSt.topOverlay}>
        <View style={mapSt.searchBar}>
          <View style={mapSt.searchMagWrap}>
            <View style={mapSt.searchMagCircle} />
            <View style={mapSt.searchMagHandle} />
          </View>
          <Text style={mapSt.searchText}>Search   Karachi, PK</Text>
        </View>

        <ScrollView
          horizontal showsHorizontalScrollIndicator={false}
          contentContainerStyle={mapSt.filterRow}
        >
          <View style={mapSt.filterPill}>
            <View style={mapSt.forkIcon}>
              <View style={mapSt.forkLeft} />
              <View style={mapSt.forkMid} />
              <View style={mapSt.forkRight} />
            </View>
            <Text style={mapSt.filterText}>Available</Text>
          </View>
          <View style={mapSt.filterPill}>
            <Text style={mapSt.filterPillA}>A</Text>
            <Text style={mapSt.filterText}>Global Dining Access</Text>
          </View>
          <View style={mapSt.filterPill}>
            <Text style={mapSt.filterText}>Collections</Text>
          </View>
          <View style={mapSt.filterPill}>
            <Text style={mapSt.filterText}>List</Text>
          </View>
        </ScrollView>
      </View>

      {/* ── BOTTOM RIGHT: Location button ── */}
      <View style={mapSt.locationBtn}>
        <View style={mapSt.arrowIcon} />
      </View>

      {/* ── BOTTOM: handle + CTA ── */}
      <View style={mapSt.bottomSheet}>
        <View style={mapSt.sheetHandle} />
        <TouchableOpacity style={mapSt.viewBtn} onPress={onViewPress} activeOpacity={0.85}>
          <Text style={mapSt.viewBtnText}>View restaurants</Text>
          <View style={mapSt.viewBtnBadge}>
            <Text style={mapSt.viewBtnBadgeText}>{restaurantCount}</Text>
          </View>
        </TouchableOpacity>
      </View>
    </>
  )

  return (
    <View style={mapSt.container}>
      <MapContent>{overlays}</MapContent>
    </View>
  )
}

const mapSt = StyleSheet.create({
  container: {
    height: SH * 0.5,
    backgroundColor: C.mapBg,
    position: 'relative',
  },

  topOverlay: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 32,
    left: 0, right: 0,
    paddingHorizontal: 10,
    gap: 8,
    zIndex: 10,
  },
  searchBar: {
    backgroundColor: 'rgba(0,0,0,0.92)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  searchMagWrap:   { width: 16, height: 16, position: 'relative' },
  searchMagCircle: { width: 10, height: 10, borderRadius: 5, borderWidth: 1.8, borderColor: '#9a9590', position: 'absolute', top: 0, left: 0 },
  searchMagHandle: { width: 6, height: 1.8, backgroundColor: '#9a9590', position: 'absolute', bottom: 0, right: 0, transform: [{ rotate: '45deg' }] },
  searchText:      { fontSize: 15, color: C.textPrimary, fontWeight: '400', opacity: 0.7, flex: 1 },

  filterRow: { flexDirection: 'row', gap: 8, paddingRight: 10 },
  filterPill: {
    backgroundColor: 'rgba(0,0,0,0.88)',
    borderRadius: 99,
    paddingHorizontal: 13,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
  },
  filterText:   { fontSize: 13, color: C.textPrimary, fontWeight: '600' },
  filterPillA:  { fontSize: 14, color: C.textPrimary, fontWeight: '800', fontStyle: 'italic' },

  forkIcon:  { width: 10, height: 16, position: 'relative', justifyContent: 'flex-end' },
  forkLeft:  { position: 'absolute', top: 0, left: 0,   width: 2, height: 8,  backgroundColor: C.textPrimary, borderRadius: 1 },
  forkMid:   { position: 'absolute', top: 0, left: 4,   width: 2, height: 10, backgroundColor: C.textPrimary, borderRadius: 1 },
  forkRight: { position: 'absolute', top: 0, right: 0,  width: 2, height: 8,  backgroundColor: C.textPrimary, borderRadius: 1 },

  locationBtn: {
    position: 'absolute',
    bottom: 84,
    right: 12,
    width: 42, height: 42,
    backgroundColor: 'rgba(0,0,0,0.88)',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    zIndex: 10,
  },
  arrowIcon: {
    width: 0, height: 0,
    borderLeftWidth: 7, borderRightWidth: 7, borderBottomWidth: 12,
    borderLeftColor: 'transparent', borderRightColor: 'transparent',
    borderBottomColor: C.textPrimary,
    transform: [{ rotate: '30deg' }],
  },

  bottomSheet: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    backgroundColor: 'rgba(0,0,0,0.0)',
    alignItems: 'center',
    paddingBottom: 14,
    paddingTop: 8,
    zIndex: 10,
  },
  sheetHandle: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.28)',
    marginBottom: 14,
  },
  viewBtn: {
    backgroundColor: C.accent,
    borderRadius: 99,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 30, paddingVertical: 14,
    gap: 10,
  },
  viewBtnText:      { fontSize: 15, fontWeight: '800', color: C.white, letterSpacing: -0.2 },
  viewBtnBadge:     { backgroundColor: 'rgba(255,255,255,0.22)', borderRadius: 99, paddingHorizontal: 8, paddingVertical: 2 },
  viewBtnBadgeText: { fontSize: 12, fontWeight: '700', color: C.white },

  pinWrap:   { alignItems: 'center' },
  pinCircle: { width: 16, height: 16, borderRadius: 8, backgroundColor: C.slotBlue, borderWidth: 2.5, borderColor: C.white },
  pinTail:   { width: 0, height: 0, borderLeftWidth: 5, borderRightWidth: 5, borderTopWidth: 7, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: C.slotBlue, marginTop: -1 },
})

/* ─── Restaurant Card ─────────────────────────────────────────────────────── */
function RestaurantCard({ item, index, onTimePress, onCardPress }) {
  const timeSlots = generateTimeSlots(item.openingTime, item.closingTime)
  const rating    = parseFloat((4.2 + (index % 4) * 0.2).toFixed(1))
  const reviews   = `${((index + 1) * 1.1).toFixed(1)}k`
  const cuisines  = ['Italian', 'American', 'Japanese', 'French', 'Indian', 'Chinese', 'Mexican']
  const cuisine   = cuisines[index % cuisines.length]
  const prices    = ['$', '$$', '$$$', '$$$$']
  const price     = prices[index % 4]

  return (
    <TouchableOpacity
      style={rc.card}
      activeOpacity={0.92}
      onPress={() => onCardPress(item)}
    >
      <View style={rc.imgWrap}>
        <Image source={{ uri: getThumb(item.id) }} style={rc.img} resizeMode="cover" />
        <View style={rc.dotsRow}>
          {[0, 1, 2].map(i => (
            <View key={i} style={[rc.dot, i === 0 && rc.dotActive]} />
          ))}
        </View>
      </View>

      <View style={rc.body}>
        <View style={rc.nameRow}>
          <Text style={rc.name} numberOfLines={1}>{item.name}</Text>
          <TouchableOpacity style={rc.heartBtn} activeOpacity={0.7} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <View style={rc.heartWrap}>
              <View style={rc.hL} /><View style={rc.hR} /><View style={rc.hTip} />
            </View>
          </TouchableOpacity>
        </View>

        <View style={rc.metaRow}>
          <View style={rc.starIcon} />
          <Text style={rc.metaRating}>{rating}</Text>
          <Text style={rc.metaReviews}>({reviews})</Text>
          <Text style={rc.metaDot}>·</Text>
          <Text style={rc.metaText}>{cuisine}</Text>
          <Text style={rc.metaDot}>·</Text>
          <Text style={rc.metaText}>{price}</Text>
        </View>

        <View style={rc.locRow}>
          <View style={rc.pinIconWrap}>
            <View style={rc.pinCircle} />
            <View style={rc.pinTail} />
          </View>
          <Text style={rc.locText} numberOfLines={1}>
            {item.location}  ·  {((index + 1) * 3.2).toFixed(1)} mi
          </Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={rc.slotsScroll}
        >
          {timeSlots.slice(0, 7).map(slot => (
            <TouchableOpacity
              key={slot}
              style={rc.slotBtn}
              activeOpacity={0.75}
              onPress={() => onTimePress(item, slot)}
            >
              <Text style={rc.slotTime}>{slot}</Text>
              <Text style={rc.slotLabel}>DINING ROOM</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    </TouchableOpacity>
  )
}

const rc = StyleSheet.create({
  card:    { backgroundColor: C.bgCard, borderRadius: 0, overflow: 'hidden', borderBottomWidth: 1, borderBottomColor: C.border, marginBottom: 0 },

  imgWrap: { height: 310, position: 'relative', backgroundColor: '#1a1a1a' },
  img:     { ...StyleSheet.absoluteFillObject },
  dotsRow: { position: 'absolute', bottom: 14, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot:     { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.35)' },
  dotActive: { backgroundColor: 'rgba(255,255,255,0.88)', width: 7 },

  body: { padding: 16, gap: 10 },

  nameRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  name:    { fontSize: 26, fontWeight: '800', color: C.textPrimary, letterSpacing: -0.5, flex: 1 },

  heartBtn:  { padding: 4, marginLeft: 8 },
  heartWrap: { width: 22, height: 20, position: 'relative' },
  hL:        { position: 'absolute', top: 0, left: 0, width: 11, height: 11, borderRadius: 6, borderWidth: 1.5, borderColor: C.textSecond, transform: [{ rotate: '-45deg' }, { translateX: 1 }] },
  hR:        { position: 'absolute', top: 0, right: 0, width: 11, height: 11, borderRadius: 6, borderWidth: 1.5, borderColor: C.textSecond, transform: [{ rotate: '45deg' }, { translateX: -1 }] },
  hTip:      { position: 'absolute', bottom: 0, left: '50%', width: 0, height: 0, borderLeftWidth: 7, borderRightWidth: 7, borderTopWidth: 10, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: C.textSecond, transform: [{ translateX: -7 }] },

  metaRow:    { flexDirection: 'row', alignItems: 'center', gap: 4, flexWrap: 'wrap' },
  starIcon:   { width: 12, height: 12, backgroundColor: C.accent, borderRadius: 2, transform: [{ rotate: '45deg' }] },
  metaRating: { fontSize: 14, color: C.accent, fontWeight: '700' },
  metaReviews:{ fontSize: 13, color: C.textSecond },
  metaDot:    { fontSize: 13, color: C.textThird },
  metaText:   { fontSize: 13, color: C.textSecond },

  locRow:     { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pinIconWrap:{ width: 9, height: 13, alignItems: 'center' },
  pinCircle:  { width: 8, height: 8, borderRadius: 4, borderWidth: 1.5, borderColor: C.textSecond },
  pinTail:    { width: 0, height: 0, borderLeftWidth: 3, borderRightWidth: 3, borderTopWidth: 5, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: C.textSecond, marginTop: -1 },
  locText:    { fontSize: 13, color: C.textSecond, flex: 1 },

 slotsScroll: { gap: 5, paddingBottom: 2 },
slotBtn: {
  backgroundColor: C.slotBlue,
  borderRadius: 0,
  paddingHorizontal: 14,
  paddingVertical: 11,
  alignItems: 'center',
  minWidth: 90,
  borderRightWidth: 1,
  borderRightColor: 'rgba(255,255,255,0.15)',
},
slotTime:  { fontSize: 13, fontWeight: '700', color: C.white, letterSpacing: 0 },
slotLabel: { fontSize: 10, fontWeight: '600', color: 'rgba(255,255,255,0.75)', marginTop: 3, letterSpacing: 0.3, textTransform: 'uppercase' },
  bookingBar: {
    borderTopWidth: 1, borderTopColor: C.border,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 14, gap: 10,
    backgroundColor: C.bgCard,
  },
  peopleIcon: { width: 24, height: 18, position: 'relative' },
  pHead1: { position: 'absolute', top: 0, left: 1,  width: 8, height: 8, borderRadius: 4, borderWidth: 1.5, borderColor: C.textSecond },
  pHead2: { position: 'absolute', top: 0, right: 1, width: 8, height: 8, borderRadius: 4, borderWidth: 1.5, borderColor: C.textSecond },
  pBody:  { position: 'absolute', bottom: 0, left: 0, right: 0, height: 8, borderTopLeftRadius: 8, borderTopRightRadius: 8, borderWidth: 1.5, borderBottomWidth: 0, borderColor: C.textSecond },
  bookingText: { fontSize: 15, fontWeight: '700', color: C.textPrimary, letterSpacing: -0.2 },
})

/* ─── Main Screen ─────────────────────────────────────────────────────────── */
export default function HomeScreen({ navigation }) {
  const [restaurants, setRestaurants]   = useState([])
  const [filtered, setFiltered]         = useState([])
  const [loading, setLoading]           = useState(true)
  const [refreshing, setRefreshing]     = useState(false)
  const [activeFilter, setActiveFilter] = useState('All')
  const [featuredIdx, setFeaturedIdx]   = useState(0)

  const [toastMsg, setToastMsg]         = useState('')
  const [toastVisible, setToastVisible] = useState(false)
  const toastTimer = useRef(null)
  const toastIndex = useRef(0)

  const listRef = useRef(null)

  const fetchRestaurants = async () => {
    try {
      const res = await api.get('/restaurants')
      setRestaurants(res.data.restaurants)
      setFiltered(res.data.restaurants)
    } catch (err) {
      console.error('Fetch error:', err)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => { fetchRestaurants() }, [])

  useEffect(() => {
    const showNext = () => {
      setToastMsg(TOASTS[toastIndex.current % TOASTS.length])
      toastIndex.current += 1
      setToastVisible(true)
      toastTimer.current = setTimeout(() => {
        setToastVisible(false)
        toastTimer.current = setTimeout(showNext, 8000)
      }, 3500)
    }
    toastTimer.current = setTimeout(showNext, 5000)
    return () => clearTimeout(toastTimer.current)
  }, [])

  const handleViewRestaurants = () => {
    listRef.current?.scrollToOffset({ offset: SH * 0.5, animated: true })
  }

  const goReservation = (restaurant, time = null) => {
    navigation.navigate('Reservation', { restaurant, preSelectedTime: time })
  }

  if (loading) {
    return (
      <View style={s.loadingScreen}>
        <StatusBar barStyle="light-content" backgroundColor={C.bg} />
        <ActivityIndicator size="large" color={C.accent} />
        <Text style={s.loadingText}>Finding restaurants near you</Text>
      </View>
    )
  }

  const SNAP = SW

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <FlatList
        ref={listRef}
        data={filtered}
        keyExtractor={item => item.id.toString()}
        renderItem={({ item, index }) => (
          <RestaurantCard
            item={item}
            index={index}
            onTimePress={(r, slot) => goReservation(r, slot)}
            onCardPress={(r) => goReservation(r)}
          />
        )}
        contentContainerStyle={s.list}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); fetchRestaurants() }}
            tintColor={C.accent} colors={[C.accent]}
          />
        }
        ListEmptyComponent={
          <View style={s.empty}>
            <Text style={s.emptyTitle}>No restaurants found</Text>
            <Text style={s.emptySub}>Try a different search</Text>
          </View>
        }
        ListHeaderComponent={
          <>
            {/* ── Map — half screen ── */}
            <MapSection
              restaurants={restaurants}
              onMarkerPress={(r) => goReservation(r)}
              onViewPress={handleViewRestaurants}
              restaurantCount={filtered.length}
            />

            {/* ── Featured cards carousel ── */}
            <View style={s.featSection}>
              <ScrollView
                horizontal showsHorizontalScrollIndicator={false}
                snapToInterval={SNAP} decelerationRate="fast"
                onMomentumScrollEnd={e => setFeaturedIdx(Math.round(e.nativeEvent.contentOffset.x / SNAP))}
                contentContainerStyle={s.featScroll}
              >
                {FEATURED.map(f => (
                  <TouchableOpacity key={f.id} activeOpacity={0.88} style={[s.featCard, { width: SNAP - 32 }]}>
                    <Image source={{ uri: f.img }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                    <View style={s.featOverlay} />
                    <View style={s.featContent}>
                      <Text style={s.featLabel}>{f.label}</Text>
                      <Text style={s.featTitle}>{f.title}</Text>
                      <Text style={s.featSub} numberOfLines={2}>{f.sub}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <View style={s.dotsRow}>
                {FEATURED.map((_, i) => <View key={i} style={[s.dot, i === featuredIdx && s.dotActive]} />)}
              </View>
            </View>

            {/* ── Filter chips ── */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filtersWrap}>
              {FILTERS.map(f => (
                <TouchableOpacity
                  key={f}
                  style={[s.chip, activeFilter === f && s.chipActive]}
                  onPress={() => setActiveFilter(f)}
                  activeOpacity={0.75}
                >
                  <Text style={[s.chipText, activeFilter === f && s.chipTextActive]}>{f}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* ── Section title ── */}
            <View style={s.sectionRow}>
              <Text style={s.sectionTitle}>
                {activeFilter === 'All' ? 'All Restaurants' : activeFilter}
              </Text>
              <Text style={s.sectionCount}>{filtered.length}</Text>
            </View>
          </>
        }
      />

      <FunnyToast msg={toastMsg} visible={toastVisible} />
    </View>
  )
}

const s = StyleSheet.create({
  root:          { flex: 1, backgroundColor: C.bg },
  loadingScreen: { flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center', gap: 16 },
  loadingText:   { color: C.textSecond, fontSize: 13 },

  list: { paddingBottom: 40 },

  featSection:  { paddingTop: 16, paddingBottom: 4 },
  featScroll:   { paddingHorizontal: 16, gap: 12 },
  featCard:     { height: 200, borderRadius: 14, overflow: 'hidden', backgroundColor: C.bgCard },
  featOverlay:  { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.48)' },
  featContent:  { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 16 },
  featLabel:    { fontSize: 11, fontWeight: '700', color: C.accent, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 5 },
  featTitle:    { fontSize: 20, fontWeight: '800', color: C.white, lineHeight: 26, letterSpacing: -0.4, marginBottom: 5 },
  featSub:      { fontSize: 13, color: 'rgba(255,255,255,0.68)', lineHeight: 18 },

  dotsRow:   { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 10, marginBottom: 16 },
  dot:       { width: 5, height: 5, borderRadius: 3, backgroundColor: C.textThird },
  dotActive: { width: 16, backgroundColor: C.accent },

  filtersWrap:    { paddingHorizontal: 16, gap: 8, marginBottom: 16 },
  chip:           { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 99, borderWidth: 1, borderColor: C.border, backgroundColor: C.bgInput },
  chipActive:     { backgroundColor: C.accent, borderColor: C.accent },
  chipText:       { fontSize: 13, fontWeight: '600', color: C.textSecond },
  chipTextActive: { color: C.white },

  sectionRow:   { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 8, marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: C.textPrimary, flex: 1 },
  sectionCount: { fontSize: 13, color: C.textThird, fontWeight: '600' },

  empty:      { paddingTop: 60, alignItems: 'center', gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '600', color: C.textSecond },
  emptySub:   { fontSize: 13, color: C.textThird },
})