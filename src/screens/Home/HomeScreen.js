import React, { useState, useEffect, useRef } from 'react'
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator, RefreshControl,
  TextInput, StatusBar, Platform, ScrollView,
  Dimensions, Image, Animated, Easing,
} from 'react-native'
import api from '../../services/api'

const { width: SW } = Dimensions.get('window')

const C = {
  bg:          '#1a1a1a',
  bgCard:      '#242424',
  bgInput:     '#2a2a2a',
  border:      '#2e2e2e',
  accent:      '#f04e37',
  slotBlue:    '#1E5BC6',
  white:       '#ffffff',
  textPrimary: '#f0ede8',
  textSecond:  '#8a8580',
  textThird:   '#4a4744',
}

const FEATURED = [
  {
    id: 'f1',
    label: 'Guides',
    title: 'The Seatly Guide to\nDate Night',
    sub: 'Every romance, new or old, comfortable or awkward, is tested.',
    img: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=700&q=80',
  },
  {
    id: 'f2',
    label: 'Trending',
    title: 'Patio Season\nIs Here',
    sub: 'Prime outdoor dining. Book before it fills up.',
    img: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=700&q=80',
  },
  {
    id: 'f3',
    label: 'New Openings',
    title: 'Fresh Tables\nThis Week',
    sub: 'The newest restaurants worth your time right now.',
    img: 'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=700&q=80',
  },
]

const FILTERS = ['All', 'Fine Dining', 'Casual', 'Brunch', 'Rooftop', 'Italian', 'Asian', 'Steakhouse']

const THUMB_IMGS = [
  'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=200&q=70',
  'https://images.unsplash.com/photo-1544148103-0773bf10d330?w=200&q=70',
  'https://images.unsplash.com/photo-1592417817098-8fd3d9eb14a5?w=200&q=70',
  'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=200&q=70',
  'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=200&q=70',
  'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=200&q=70',
]

const TOASTS = [
  'Bhook lagi hee? Table book karo abhi.',
  'Table nahi mil raha? Hum hain na.',
  'Ghar ka khana khaya toh khaya, ab kuch fancy karo.',
  'Aaj ka plan: Khaana. Location: Tum decide karo.',
  'Dil bhi bhar gaya, pet bhi bharno hai?',
  'Sirf scroll mat karo, kuch book bhi karo!',
  'Kal ka plan aaj bana lo. Tables bhar jaati hain.',
  'Pehle table, phir baaki sab.',
  'Hungry or just bored? Either way, book a table.',
  'Ye screen khud se nahi khaati, tum bhi nahi khaoge?',
]

function getThumb(id) {
  return THUMB_IMGS[parseInt(id, 10) % THUMB_IMGS.length]
    || 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=200&q=70'
}

// ── Full time slots: opening → closing, every 30 min ─────────────────────────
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
      slots.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`)
    }
    return slots
  } catch {
    return ['12:00', '12:30', '13:00', '13:30', '14:00']
  }
}

// ── Stars ─────────────────────────────────────────────────────────────────────
function Stars({ rating = 4.5, reviews = '2.9k' }) {
  return (
    <View style={sr.row}>
      {Array.from({ length: 5 }, (_, i) => (
        <View
          key={i}
          style={[
            sr.star,
            i < Math.floor(rating) ? sr.full
              : i < rating           ? sr.half
              :                        sr.empty,
          ]}
        />
      ))}
      <Text style={sr.val}>{rating.toFixed(1)}</Text>
      <Text style={sr.rev}>({reviews})</Text>
    </View>
  )
}
const sr = StyleSheet.create({
  row:   { flexDirection: 'row', alignItems: 'center', gap: 3 },
  star:  { width: 7, height: 7, borderRadius: 1.5 },
  full:  { backgroundColor: C.accent },
  half:  { backgroundColor: C.accent, opacity: 0.5 },
  empty: { backgroundColor: C.textThird },
  val:   { fontSize: 12, color: C.textPrimary, fontWeight: '700', marginLeft: 3 },
  rev:   { fontSize: 11, color: C.textSecond },
})

// ── Toast Component ───────────────────────────────────────────────────────────
function FunnyToast({ msg, visible }) {
  const translateY = useRef(new Animated.Value(80)).current
  const opacity    = useRef(new Animated.Value(0)).current

  useEffect(() => {
    if (visible && msg) {
      Animated.parallel([
        Animated.spring(translateY, { toValue: 0, useNativeDriver: true, tension: 70, friction: 10 }),
        Animated.timing(opacity,    { toValue: 1, duration: 220, useNativeDriver: true }),
      ]).start()
    } else {
      Animated.parallel([
        Animated.timing(translateY, { toValue: 80, duration: 260, useNativeDriver: true }),
        Animated.timing(opacity,    { toValue: 0,  duration: 220, useNativeDriver: true }),
      ]).start()
    }
  }, [visible, msg])

  return (
    <Animated.View style={[toast.wrap, { opacity, transform: [{ translateY }] }]} pointerEvents="none">
      <View style={toast.pill}>
        <Text style={toast.text}>{msg}</Text>
      </View>
    </Animated.View>
  )
}
const toast = StyleSheet.create({
  wrap: {
    position: 'absolute', bottom: 32, left: 20, right: 20,
    alignItems: 'center', zIndex: 999,
  },
  pill: {
    backgroundColor: '#2a2a2a',
    borderRadius: 20, borderWidth: 1, borderColor: '#3a3a3a',
    paddingHorizontal: 18, paddingVertical: 12,
    maxWidth: SW - 40,
    shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 16, shadowOffset: { width: 0, height: 4 },
  },
  text: {
    color: C.textPrimary, fontSize: 13, fontWeight: '600',
    textAlign: 'center', lineHeight: 20,
  },
})

// ── Time Slot Picker Modal (bottom sheet style) ───────────────────────────────
// Shows when user taps the card body (not a slot button)
function SlotPickerSheet({ visible, restaurant, onSelect, onClose }) {
  const translateY = useRef(new Animated.Value(400)).current
  const opacity    = useRef(new Animated.Value(0)).current

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(translateY, { toValue: 0, useNativeDriver: true, tension: 70, friction: 11 }),
        Animated.timing(opacity,    { toValue: 1, duration: 200, useNativeDriver: true }),
      ]).start()
    } else {
      Animated.parallel([
        Animated.timing(translateY, { toValue: 400, duration: 250, useNativeDriver: true }),
        Animated.timing(opacity,    { toValue: 0,   duration: 200, useNativeDriver: true }),
      ]).start()
    }
  }, [visible])

  if (!restaurant) return null
  const slots = generateTimeSlots(restaurant.openingTime, restaurant.closingTime)

  return (
    <Animated.View style={[sheet.overlay, { opacity }]} pointerEvents={visible ? 'auto' : 'none'}>
      <TouchableOpacity style={StyleSheet.absoluteFill} onPress={onClose} activeOpacity={1} />
      <Animated.View style={[sheet.box, { transform: [{ translateY }] }]}>
        <View style={sheet.handle} />
        <Text style={sheet.title}>{restaurant.name}</Text>
        <Text style={sheet.sub}>Pick a time to book</Text>
        <View style={sheet.grid}>
          {slots.map(slot => (
            <TouchableOpacity
              key={slot}
              style={sheet.chip}
              onPress={() => onSelect(slot)}
              activeOpacity={0.75}
            >
              <Text style={sheet.chipTime}>{slot}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </Animated.View>
    </Animated.View>
  )
}
const sheet = StyleSheet.create({
  overlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end', zIndex: 100,
  },
  box: {
    backgroundColor: '#1e1e1e', borderTopLeftRadius: 24, borderTopRightRadius: 24,
    paddingTop: 12, paddingHorizontal: 20, paddingBottom: 40,
    borderWidth: 1, borderBottomWidth: 0, borderColor: '#303030',
  },
  handle: {
    width: 36, height: 4, borderRadius: 2, backgroundColor: '#404040',
    alignSelf: 'center', marginBottom: 18,
  },
  title:  { fontSize: 18, fontWeight: '800', color: C.textPrimary, letterSpacing: -0.3, marginBottom: 4 },
  sub:    { fontSize: 13, color: C.textSecond, marginBottom: 18 },
  grid:   { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  chip: {
    backgroundColor: C.slotBlue, borderRadius: 10,
    paddingHorizontal: 16, paddingVertical: 11,
  },
  chipTime: { fontSize: 14, fontWeight: '700', color: C.white },
})

// ── Main Screen ───────────────────────────────────────────────────────────────
export default function HomeScreen({ navigation }) {
  const [restaurants, setRestaurants]   = useState([])
  const [filtered, setFiltered]         = useState([])
  const [loading, setLoading]           = useState(true)
  const [refreshing, setRefreshing]     = useState(false)
  const [search, setSearch]             = useState('')
  const [focused, setFocused]           = useState(false)
  const [activeFilter, setActiveFilter] = useState('All')
  const [featuredIdx, setFeaturedIdx]   = useState(0)

  // Toast state
  const [toastMsg, setToastMsg]         = useState('')
  const [toastVisible, setToastVisible] = useState(false)
  const toastTimer  = useRef(null)
  const toastIndex  = useRef(0)

  // Slot picker sheet — only shown when user taps card body (no time selected)
  const [sheetRestaurant, setSheetRestaurant] = useState(null)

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
    const q = search.toLowerCase()
    setFiltered(
      q === '' ? restaurants : restaurants.filter(r =>
        r.name.toLowerCase().includes(q) || r.location.toLowerCase().includes(q)
      )
    )
  }, [search, restaurants])

  // ── Funny toast cycle ──────────────────────────────────────────────────────
  useEffect(() => {
    const showNext = () => {
      const msg = TOASTS[toastIndex.current % TOASTS.length]
      toastIndex.current += 1
      setToastMsg(msg)
      setToastVisible(true)
      toastTimer.current = setTimeout(() => {
        setToastVisible(false)
        toastTimer.current = setTimeout(showNext, 8000)
      }, 3500)
    }
    toastTimer.current = setTimeout(showNext, 4000)
    return () => clearTimeout(toastTimer.current)
  }, [])

  if (loading) {
    return (
      <View style={s.loadingScreen}>
        <StatusBar barStyle="light-content" backgroundColor={C.bg} />
        <ActivityIndicator size="large" color={C.accent} />
        <Text style={s.loadingText}>Finding restaurants</Text>
      </View>
    )
  }

  // ── Navigate with pre-selected time ───────────────────────────────────────
  // time = null means user will pick time on ReservationScreen themselves
  const goReservation = (restaurant, time = null) => {
    navigation.navigate('Reservation', { restaurant, preSelectedTime: time })
  }

  // ── Card renderer ──────────────────────────────────────────────────────────
  const renderCard = ({ item, index }) => {
    const timeSlots = generateTimeSlots(item.openingTime, item.closingTime)

    return (
      <TouchableOpacity
        style={s.card}
        activeOpacity={0.88}
        // Tapping card body (not a slot) → open bottom sheet to pick time
        onPress={() => setSheetRestaurant(item)}
      >
        {/* Image */}
        <View style={s.cardImgWrap}>
          <Image
            source={{ uri: getThumb(item.id) }}
            style={s.cardImg}
            resizeMode="cover"
          />
          <View style={s.hoursPill}>
            <Text style={s.hoursPillText}>{item.openingTime} — {item.closingTime}</Text>
          </View>
        </View>

        {/* Body */}
        <View style={s.cardBody}>
          <View style={s.cardNameRow}>
            <Text style={s.cardName} numberOfLines={1}>{item.name}</Text>
            <View style={s.heart}>
              <View style={s.heartL} />
              <View style={s.heartR} />
              <View style={s.heartTip} />
            </View>
          </View>

          <Stars
            rating={parseFloat((4.2 + (index % 4) * 0.15).toFixed(1))}
            reviews={`${((index + 2) * 1.3).toFixed(1)}k`}
          />

          <View style={s.locationRow}>
            <View style={s.locationDot} />
            <Text style={s.locationText} numberOfLines={1}>{item.location}</Text>
          </View>

          {/* ── Time Slot Buttons ──
              Pressing a slot button navigates DIRECTLY with that time pre-selected.
              stopPropagation prevents card's onPress (bottom sheet) from also firing. */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.slotsWrap}
          >
            {timeSlots.map((slot) => (
              <TouchableOpacity
                key={slot}
                style={s.slotBtn}
                activeOpacity={0.75}
                onPress={(e) => {
                  e.stopPropagation && e.stopPropagation()
                  // Go directly — time is already decided, no need to select again
                  goReservation(item, slot)
                }}
              >
                <Text style={s.slotTime}>{slot}</Text>
                <Text style={s.slotLabel}>BOOK</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </TouchableOpacity>
    )
  }

  const SNAP = SW - 28

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor={C.bg} />

      <FlatList
        data={filtered}
        keyExtractor={item => item.id.toString()}
        renderItem={renderCard}
        contentContainerStyle={s.list}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); fetchRestaurants() }}
            tintColor={C.accent}
            colors={[C.accent]}
          />
        }
        ListEmptyComponent={
          <View style={s.empty}>
            <Text style={s.emptyTitle}>No results</Text>
            <Text style={s.emptySub}>Try a different search</Text>
          </View>
        }
        ListHeaderComponent={
          <>
            {/* Search */}
            <View style={s.searchWrap}>
              <View style={[s.searchBox, focused && s.searchFocused]}>
                <View style={s.magWrap}>
                  <View style={s.magCircle} />
                  <View style={s.magHandle} />
                </View>
                <TextInput
                  style={s.searchInput}
                  placeholder="Search restaurants, locations..."
                  placeholderTextColor={C.textThird}
                  value={search}
                  onChangeText={setSearch}
                  onFocus={() => setFocused(true)}
                  onBlur={() => setFocused(false)}
                  selectionColor={C.accent}
                />
                {search.length > 0 && (
                  <TouchableOpacity onPress={() => setSearch('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <View style={s.clearBtn}>
                      <Text style={s.clearX}>x</Text>
                    </View>
                  </TouchableOpacity>
                )}
              </View>
              {search.length > 0 && (
                <Text style={s.searchCount}>
                  {filtered.length} result{filtered.length !== 1 ? 's' : ''}
                </Text>
              )}
            </View>

            {search.length === 0 && (
              <>
                {/* Featured slider */}
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  snapToInterval={SNAP}
                  decelerationRate="fast"
                  onMomentumScrollEnd={e => {
                    setFeaturedIdx(Math.round(e.nativeEvent.contentOffset.x / SNAP))
                  }}
                  contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}
                >
                  {FEATURED.map(f => (
                    <TouchableOpacity key={f.id} activeOpacity={0.88} style={[s.featCard, { width: SNAP - 12 }]}>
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

                {/* Dots */}
                <View style={s.dotsRow}>
                  {FEATURED.map((_, i) => (
                    <View key={i} style={[s.dot, i === featuredIdx && s.dotActive]} />
                  ))}
                </View>

                {/* Filters */}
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

                {/* Section title */}
                <View style={s.sectionRow}>
                  <View style={s.boltWrap}>
                    <View style={s.boltTop} />
                    <View style={s.boltBot} />
                  </View>
                  <Text style={s.sectionTitle}>
                    {activeFilter === 'All' ? 'All Restaurants' : activeFilter}
                  </Text>
                  <Text style={s.sectionCount}>{filtered.length}</Text>
                </View>
              </>
            )}
          </>
        }
      />

      {/* ── Slot picker bottom sheet ──
          Only appears when user taps card body.
          After selecting a time here, navigates with that time pre-selected. */}
      <SlotPickerSheet
        visible={!!sheetRestaurant}
        restaurant={sheetRestaurant}
        onSelect={(slot) => {
          const restaurant = sheetRestaurant
          setSheetRestaurant(null)
          goReservation(restaurant, slot)
        }}
        onClose={() => setSheetRestaurant(null)}
      />

      {/* Funny toast */}
      <FunnyToast msg={toastMsg} visible={toastVisible} />
    </View>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },

  loadingScreen: { flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center', gap: 16 },
  loadingText:   { color: C.textSecond, fontSize: 13 },

  searchWrap: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 56 : 40,
    paddingBottom: 16,
    gap: 8,
  },
  searchBox: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: C.bgInput, borderRadius: 14,
    paddingHorizontal: 16, paddingVertical: 14,
    borderWidth: 1, borderColor: C.border, gap: 12,
  },
  searchFocused: { borderColor: C.accent },
  magWrap:    { width: 16, height: 16, position: 'relative' },
  magCircle:  { width: 10, height: 10, borderRadius: 5, borderWidth: 1.5, borderColor: C.textSecond, position: 'absolute', top: 0, left: 0 },
  magHandle:  { width: 5, height: 1.5, backgroundColor: C.textSecond, position: 'absolute', bottom: 1, right: 0, transform: [{ rotate: '45deg' }] },
  searchInput: { flex: 1, fontSize: 14, color: C.textPrimary, padding: 0 },
  clearBtn:   { width: 18, height: 18, borderRadius: 9, backgroundColor: C.textThird, justifyContent: 'center', alignItems: 'center' },
  clearX:     { color: C.bg, fontSize: 10, fontWeight: '700', lineHeight: 14 },
  searchCount: { fontSize: 12, color: C.textThird, paddingHorizontal: 4 },

  featCard:    { height: 220, borderRadius: 16, overflow: 'hidden', backgroundColor: C.bgCard },
  featOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.50)' },
  featContent: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 18 },
  featLabel:   { fontSize: 11, fontWeight: '700', color: C.accent, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 6 },
  featTitle:   { fontSize: 22, fontWeight: '800', color: C.white, lineHeight: 28, letterSpacing: -0.4, marginBottom: 6 },
  featSub:     { fontSize: 13, color: 'rgba(255,255,255,0.68)', lineHeight: 19 },

  dotsRow:   { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 12, marginBottom: 20 },
  dot:       { width: 5, height: 5, borderRadius: 3, backgroundColor: C.textThird },
  dotActive: { width: 18, backgroundColor: C.accent },

  filtersWrap:    { paddingHorizontal: 20, gap: 8, marginBottom: 20 },
  chip:           { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 99, borderWidth: 1, borderColor: C.border, backgroundColor: C.bgInput },
  chipActive:     { backgroundColor: C.accent, borderColor: C.accent },
  chipText:       { fontSize: 13, fontWeight: '600', color: C.textSecond },
  chipTextActive: { color: C.white },

  sectionRow:   { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, gap: 8, marginBottom: 14 },
  boltWrap:     { width: 16, height: 20, position: 'relative' },
  boltTop:      { position: 'absolute', top: 0, left: 3, width: 0, height: 0, borderLeftWidth: 6, borderRightWidth: 0, borderBottomWidth: 10, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: C.accent },
  boltBot:      { position: 'absolute', bottom: 0, right: 3, width: 0, height: 0, borderLeftWidth: 0, borderRightWidth: 6, borderTopWidth: 10, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: C.accent },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: C.textPrimary, flex: 1 },
  sectionCount: { fontSize: 13, color: C.textThird, fontWeight: '600' },

  list: { paddingHorizontal: 20, paddingBottom: 48, gap: 14 },

  card: { backgroundColor: C.bgCard, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: C.border },

  cardImgWrap: { height: 180, position: 'relative' },
  cardImg:     { ...StyleSheet.absoluteFillObject },
  hoursPill: {
    position: 'absolute', bottom: 12, right: 12,
    backgroundColor: 'rgba(26,26,26,0.82)',
    borderRadius: 99, paddingHorizontal: 10, paddingVertical: 5,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
  },
  hoursPillText: { fontSize: 11, color: C.textSecond, fontWeight: '500', letterSpacing: 0.2 },

  cardBody:    { padding: 14, gap: 8 },
  cardNameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardName:    { fontSize: 17, fontWeight: '700', color: C.textPrimary, letterSpacing: -0.3, flex: 1 },

  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  locationDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: C.textThird },
  locationText:{ fontSize: 13, color: C.textSecond, flex: 1 },

  slotsWrap: { flexDirection: 'row', gap: 8, paddingBottom: 2 },
  slotBtn: {
    backgroundColor: C.slotBlue, borderRadius: 8,
    paddingHorizontal: 14, paddingVertical: 10,
    alignItems: 'center', justifyContent: 'center', minWidth: 72,
  },
  slotTime:  { fontSize: 13, fontWeight: '700', color: C.white },
  slotLabel: { fontSize: 9, fontWeight: '600', color: 'rgba(255,255,255,0.70)', marginTop: 2, letterSpacing: 0.3 },

  heart:    { width: 20, height: 18, position: 'relative' },
  heartL:   { position: 'absolute', top: 0, left: 0, width: 10, height: 10, borderRadius: 5, borderWidth: 1.5, borderColor: C.textThird, transform: [{ rotate: '-45deg' }, { translateX: 1 }] },
  heartR:   { position: 'absolute', top: 0, right: 0, width: 10, height: 10, borderRadius: 5, borderWidth: 1.5, borderColor: C.textThird, transform: [{ rotate: '45deg' }, { translateX: -1 }] },
  heartTip: { position: 'absolute', bottom: 0, left: '50%', width: 0, height: 0, borderLeftWidth: 7, borderRightWidth: 7, borderTopWidth: 10, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: C.textThird, transform: [{ translateX: -7 }] },

  empty:      { paddingTop: 60, alignItems: 'center', gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '600', color: C.textSecond },
  emptySub:   { fontSize: 13, color: C.textThird },
})