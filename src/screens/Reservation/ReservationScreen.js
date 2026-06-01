import React, { useState, useEffect, useRef } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity,
  Alert, ActivityIndicator, ScrollView, Platform,
  Modal, Animated, Dimensions, Image,
} from 'react-native'
import api from '../../services/api'

import { Feather as Icon } from '@expo/vector-icons'
import { MaterialCommunityIcons as MIcon } from '@expo/vector-icons'

const { width: SW } = Dimensions.get('window')

const ACCENT = '#f04e37'
const BG     = '#0d0d0d'
const CARD   = '#1a1a1a'
const BORDER = '#2a2a2a'
const TXT    = '#ffffff'
const SUB    = '#888888'
const SUB2   = '#555555'

const THUMB_IMGS = [
  'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600&q=80',
  'https://images.unsplash.com/photo-1544148103-0773bf10d330?w=600&q=80',
  'https://images.unsplash.com/photo-1592417817098-8fd3d9eb14a5?w=600&q=80',
  'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=600&q=80',
  'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=600&q=80',
  'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=600&q=80',
]

const TC_ITEMS = [
  {
    heading: 'Confirmation',
    body: 'All reservation requests are subject to restaurant approval. You will receive a notification once your booking is accepted or declined.',
  },
  {
    heading: 'Cancellation',
    body: 'Please cancel at least 2 hours before your reservation time. Late cancellations or no-shows may result in a temporary hold on future bookings.',
  },
  {
    heading: 'Arrival',
    body: 'We kindly ask that you arrive within 15 minutes of your reservation time. Tables may be released after this window during busy periods.',
  },
  {
    heading: 'Party Size',
    body: 'For parties of 8 or more, please contact the restaurant directly to arrange a group booking with special arrangements.',
  },
  {
    heading: 'Special Requests',
    body: 'Dietary requirements, allergies, or special occasion requests should be communicated directly to the restaurant after your reservation is confirmed.',
  },
]

function getThumb(id) {
  if (!id) return THUMB_IMGS[0]
  return THUMB_IMGS[parseInt(id, 10) % THUMB_IMGS.length]
}

function fmtDate(raw) {
  if (!raw) return ''
  const d = new Date(raw)
  if (isNaN(d)) return raw
  const dd   = String(d.getDate()).padStart(2, '0')
  const mm   = String(d.getMonth() + 1).padStart(2, '0')
  const yyyy = d.getFullYear()
  return `${dd}-${mm}-${yyyy}`
}

function formatTime(raw) {
  if (!raw) return ''
  const [hStr, mStr] = raw.split(':')
  let h = parseInt(hStr, 10)
  const m      = mStr || '00'
  const suffix = h < 12 ? 'AM' : 'PM'
  const display = h === 0 ? 12 : h > 12 ? h - 12 : h
  return `${display}:${m} ${suffix}`
}

function normalizeTime(raw) {
  if (!raw) return ''
  const trimmed = raw.trim()
  const upper   = trimmed.toUpperCase()
  if (!upper.includes('AM') && !upper.includes('PM')) {
    const [h, m] = trimmed.split(':')
    return `${String(parseInt(h, 10)).padStart(2, '0')}:${(m || '00').padStart(2, '0')}`
  }
  const isPM  = upper.includes('PM')
  const clean = upper.replace('AM', '').replace('PM', '').trim()
  const [hStr, mStr] = clean.split(':')
  let h = parseInt(hStr, 10)
  const m = (mStr || '00').trim().padStart(2, '0')
  if (isPM && h !== 12) h += 12
  if (!isPM && h === 12) h = 0
  return `${String(h).padStart(2, '0')}:${m}`
}

/* ─── Parse description string into blocks ───────────────────────────── */
function parseDescription(raw) {
  if (!raw || !raw.trim()) return []
  return raw.split('\n\n').map((block, i) => {
    if (block.startsWith('## ')) {
      return { id: `d${i}`, type: 'heading', text: block.replace('## ', '') }
    }
    return { id: `d${i}`, type: 'paragraph', text: block }
  }).filter(b => b.text.trim())
}

/* ─── About Section ──────────────────────────────────────────────────── */
function AboutSection({ description }) {
  const blocks = parseDescription(description)
  if (!blocks.length) return null

  return (
    <View style={ab.wrap}>
      <View style={ab.headerRow}>
        <MIcon name="information-outline" size={16} color={ACCENT} />
        <Text style={ab.headerTitle}>ABOUT</Text>
      </View>
      <View style={ab.card}>
        {blocks.map((block, i) => (
          block.type === 'heading' ? (
            <Text key={block.id} style={[ab.heading, i > 0 && ab.headingSpaced]}>
              {block.text}
            </Text>
          ) : (
            <Text key={block.id} style={ab.para}>
              {block.text}
            </Text>
          )
        ))}
      </View>
    </View>
  )
}

const ab = StyleSheet.create({
  wrap:        { marginHorizontal: 16, marginTop: 20 },
  headerRow:   { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 12 },
  headerTitle: { fontSize: 13, fontWeight: '700', color: TXT, letterSpacing: 0.5 },
  card: {
    backgroundColor: CARD,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 18,
    gap: 10,
  },
  heading:       { fontSize: 16, fontWeight: '800', color: TXT, letterSpacing: -0.3 },
  headingSpaced: { marginTop: 6 },
  para:          { fontSize: 13, color: SUB, lineHeight: 21 },
})

/* ─── Terms & Conditions Section ─────────────────────────────────────── */
function TCSection() {
  const [expanded, setExpanded] = useState(false)
  const anim = useRef(new Animated.Value(0)).current

  const toggle = () => {
    Animated.timing(anim, {
      toValue: expanded ? 0 : 1,
      duration: 220,
      useNativeDriver: false,
    }).start()
    setExpanded(p => !p)
  }

  return (
    <View style={tc.wrap}>
      {/* Header row — always visible */}
      <TouchableOpacity style={tc.headerRow} onPress={toggle} activeOpacity={0.75}>
        <View style={tc.headerLeft}>
          <MIcon name="shield-check-outline" size={16} color={ACCENT} />
          <Text style={tc.headerTitle}>RESERVATION POLICY</Text>
        </View>
        <Text style={[tc.chevron, expanded && tc.chevronUp]}>›</Text>
      </TouchableOpacity>

      {/* Expandable content */}
      {expanded && (
        <View style={tc.content}>
          {TC_ITEMS.map((item, i) => (
            <View key={i} style={tc.item}>
              <View style={tc.dot} />
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={tc.itemHeading}>{item.heading}</Text>
                <Text style={tc.itemBody}>{item.body}</Text>
              </View>
            </View>
          ))}

          <View style={tc.divider} />

          <Text style={tc.footer}>
            By requesting a reservation you agree to My Table's{' '}
            <Text style={tc.footerLink}>Terms of Service</Text>
            {' '}and{' '}
            <Text style={tc.footerLink}>Privacy Policy</Text>.
            {' '}Restaurant-specific policies may also apply.
          </Text>
        </View>
      )}
    </View>
  )
}

const tc = StyleSheet.create({
  wrap: {
    marginHorizontal: 16,
    marginTop: 28,
    backgroundColor: CARD,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    overflow: 'hidden',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 15,
    paddingHorizontal: 18,
  },
  headerLeft:  { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerTitle: { fontSize: 13, fontWeight: '700', color: TXT, letterSpacing: 0.5 },
  chevron:     { fontSize: 20, color: SUB2, transform: [{ rotate: '90deg' }] },
  chevronUp:   { transform: [{ rotate: '-90deg' }] },

  content: {
    paddingHorizontal: 18,
    paddingBottom: 18,
    gap: 14,
    borderTopWidth: 1,
    borderTopColor: BORDER,
    paddingTop: 16,
  },
  item:        { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  dot:         { width: 6, height: 6, borderRadius: 3, backgroundColor: ACCENT, marginTop: 6, flexShrink: 0 },
  itemHeading: { fontSize: 13, fontWeight: '700', color: TXT },
  itemBody:    { fontSize: 12, color: SUB, lineHeight: 18 },

  divider: { height: 1, backgroundColor: BORDER, marginTop: 4 },

  footer:     { fontSize: 11, color: SUB2, lineHeight: 17 },
  footerLink: { color: ACCENT, fontWeight: '600' },
})

/* ─── Success Modal ──────────────────────────────────────────────────── */
function SuccessModal({ visible, restaurant, date, time, guests, onClose }) {
  const opacity    = useRef(new Animated.Value(0)).current
  const translateY = useRef(new Animated.Value(20)).current

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(opacity,    { toValue: 1, duration: 280, useNativeDriver: true }),
        Animated.spring(translateY, { toValue: 0, useNativeDriver: true, tension: 90, friction: 10 }),
      ]).start()
    } else {
      opacity.setValue(0)
      translateY.setValue(20)
    }
  }, [visible])

  return (
    <Modal transparent visible={visible} animationType="none" statusBarTranslucent>
      <Animated.View style={[sm.backdrop, { opacity }]}>
        <Animated.View style={[sm.card, { transform: [{ translateY }] }]}>
          <View style={sm.tick}>
            <Icon name="check" size={22} color="#4CAF50" />
          </View>
          <Text style={sm.title}>Request Sent!</Text>
          <Text style={sm.sub}>
            Pending approval from{'\n'}
            <Text style={sm.boldSub}>{restaurant?.name}</Text>
          </Text>
          <View style={sm.detailRow}>
            <View style={sm.detailItem}>
              <Text style={sm.detailLabel}>DATE</Text>
              <Text style={sm.detailVal}>{fmtDate(date)}</Text>
            </View>
            <View style={sm.detailDivider} />
            <View style={sm.detailItem}>
              <Text style={sm.detailLabel}>TIME</Text>
              <Text style={sm.detailVal}>{time}</Text>
            </View>
            <View style={sm.detailDivider} />
            <View style={sm.detailItem}>
              <Text style={sm.detailLabel}>GUESTS</Text>
              <Text style={sm.detailVal}>{guests}</Text>
            </View>
          </View>
          <TouchableOpacity style={sm.btn} onPress={onClose} activeOpacity={0.85}>
            <Text style={sm.btnText}>Done</Text>
          </TouchableOpacity>
        </Animated.View>
      </Animated.View>
    </Modal>
  )
}

/* ─── Summary Row ────────────────────────────────────────────────────── */
function SummaryRow({ iconName, label, value, last }) {
  return (
    <View style={[s.summaryRow, last && { borderBottomWidth: 0 }]}>
      <View style={s.summaryLeft}>
        <Icon name={iconName} size={17} color={ACCENT} />
        <Text style={s.summaryLabel}>{label}</Text>
      </View>
      <Text style={s.summaryValue}>{value}</Text>
    </View>
  )
}

/* ─── Main Screen ────────────────────────────────────────────────────── */
export default function ReservationScreen({ route, navigation }) {
  const { restaurant, preSelectedTime } = route.params

  const [date,           setDate]           = useState('')
  const [time,           setTime]           = useState('')
  const [guests,         setGuests]         = useState(2)
  const [loading,        setLoading]        = useState(false)
  const [tables,         setTables]         = useState([])
  const [selectedTable,  setSelectedTable]  = useState(null)
  const [tablesLoading,  setTablesLoading]  = useState(false)
  const [successVisible, setSuccessVisible] = useState(false)

  const restaurantImage = restaurant.image || getThumb(restaurant.id)

  const generateTimeSlots = () => {
    const openHour  = parseInt(restaurant.openingTime?.split(':')[0]  || 12)
    const closeHour = parseInt(restaurant.closingTime?.split(':')[0]  || 23)
    const slots = []
    for (let i = openHour; i <= closeHour; i++) {
      const hour      = i.toString().padStart(2, '0')
      const suffix    = i < 12 ? 'AM' : 'PM'
      const display12 = i === 0 ? 12 : i > 12 ? i - 12 : i
      slots.push({ value: `${hour}:00`, label: `${display12}:00 ${suffix}` })
      if (i !== closeHour)
        slots.push({ value: `${hour}:30`, label: `${display12}:30 ${suffix}` })
    }
    return slots
  }

  const timeSlots = generateTimeSlots()

  const getNext7Days = () => {
    const days = []
    for (let i = 0; i <= 7; i++) {
      const d = new Date()
      d.setDate(d.getDate() + i)
      const value      = d.toISOString().split('T')[0]
      const displayDay = i === 0 ? 'Today' : d.toLocaleDateString('en-US', { weekday: 'short' })
      const dayNum     = String(d.getDate()).padStart(2, '0')
      const mon        = d.toLocaleDateString('en-US', { month: 'short' })
      days.push({ value, displayDay, dayNum, mon })
    }
    return days
  }

  useEffect(() => {
    setDate(new Date().toISOString().split('T')[0])
    if (preSelectedTime && timeSlots.length > 0) {
      const normalized = normalizeTime(preSelectedTime)
      const match = timeSlots.find(s => s.value === normalized)
      if (match) {
        setTime(match.value)
      } else {
        const [h, m] = normalized.split(':').map(Number)
        const roundedMin = m >= 30 ? '30' : '00'
        const roundedVal = `${String(h).padStart(2, '0')}:${roundedMin}`
        const closest = timeSlots.find(s => s.value === roundedVal)
        if (closest) setTime(closest.value)
      }
    }
  }, [])

  useEffect(() => {
    if (date && time) fetchAvailableTables()
  }, [date, time])

  useEffect(() => {
    if (tables.length > 0) {
      const autoTable = tables.find(t => t.capacity >= guests)
      setSelectedTable(autoTable || null)
    }
  }, [guests])

  const fetchAvailableTables = async () => {
    try {
      setTablesLoading(true)
      setSelectedTable(null)
      const res = await api.get(`/tables/available/${restaurant.id}?date=${date}&time=${time}`)
      const available = res.data.tables || []
      setTables(available)
      const autoTable = available.find(t => t.capacity >= guests)
      if (autoTable) setSelectedTable(autoTable)
    } catch {
      setTables([])
    } finally {
      setTablesLoading(false)
    }
  }

  const handleBookingRequest = async () => {
    if (!date || !time || !selectedTable) {
      Alert.alert('Incomplete', 'Please select date and time.')
      return
    }
    try {
      setLoading(true)
      await api.post('/reservations', {
        restaurantId: restaurant.id,
        date, time, guests,
        tableId: selectedTable.id,
        status: 'pending',
      })
      setSuccessVisible(true)
    } catch (error) {
      Alert.alert('Request Failed', error.response?.data?.message || 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  const handleSuccessClose = () => {
    setSuccessVisible(false)
    navigation.goBack()
  }

  const days    = getNext7Days()
  const canBook = date && time && selectedTable && !loading
  const noTable = date && time && !tablesLoading && tables.length > 0 && !selectedTable
  const noSlots = date && time && !tablesLoading && tables.length === 0

  return (
    <>
      <ScrollView
        style={s.root}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.scroll}
      >

        {/* ── Header ── */}
        <View style={s.header}>
          <View>
            <Text style={s.headerTitle}>Make a Reservation</Text>
            <Text style={s.headerSub}>{restaurant.name?.toUpperCase()}</Text>
          </View>
        </View>

        {/* ── Restaurant Card ── */}
        <View style={s.restCard}>
          <Image source={{ uri: restaurantImage }} style={s.restImg} resizeMode="cover" />
          <View style={s.restInfo}>
            <Text style={s.restName}>{restaurant.name}</Text>
            <View style={s.restMetaRow}>
              <Icon name="star" size={11} color={ACCENT} />
              <Text style={s.restRating}>
                {' '}{restaurant.rating || '4.4'} ({restaurant.reviews || '2.2k'} reviews)
              </Text>
              <Text style={s.restDot}> · </Text>
              <Text style={s.restCuisine}>{restaurant.cuisine || 'Restaurant'}</Text>
              <Text style={s.restDot}> · </Text>
              <Text style={s.restPrice}>{restaurant.priceRange || '$$'}</Text>
            </View>
            <View style={s.restLocRow}>
              <Icon name="map-pin" size={11} color={SUB} />
              <Text style={s.restLoc}>
                {' '}{restaurant.location}
                {restaurant.distance ? ` · ${restaurant.distance}` : ''}
              </Text>
            </View>
          </View>
        </View>

        {/* ── About Section ── */}
        <AboutSection description={restaurant.description} />

        {/* ── 1. SELECT DATE ── */}
        <View style={s.sectionHeader}>
          <MIcon name="calendar-outline" size={18} color={ACCENT} />
          <Text style={s.sectionTitle}>1. SELECT DATE</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.datesRow}>
          {days.map(day => (
            <TouchableOpacity
              key={day.value}
              style={[s.dateCard, date === day.value && s.dateCardActive]}
              onPress={() => { setDate(day.value); setTime('') }}
              activeOpacity={0.8}
            >
              <Text style={[s.dateDay, date === day.value && s.dateTxtActive]}>{day.displayDay}</Text>
              <Text style={[s.dateNum, date === day.value && s.dateTxtActive]}>{day.dayNum}</Text>
              <Text style={[s.dateMon, date === day.value && s.dateTxtActive]}>{day.mon}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* ── 2. SELECT TIME ── */}
        <View style={s.sectionHeader}>
          <MIcon name="clock-outline" size={18} color={ACCENT} />
          <Text style={s.sectionTitle}>2. SELECT TIME</Text>
          {time ? (
            <TouchableOpacity onPress={() => setTime('')} style={s.changeBtn}>
              <Text style={s.changeBtnTxt}>Change</Text>
            </TouchableOpacity>
          ) : null}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.timesRow}>
          {timeSlots.map(slot => (
            <TouchableOpacity
              key={slot.value}
              style={[s.timeChip, time === slot.value && s.timeChipActive]}
              onPress={() => setTime(slot.value)}
              activeOpacity={0.8}
            >
              <Text style={[s.timeChipTxt, time === slot.value && s.timeChipTxtActive]}>
                {slot.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* ── 3. NUMBER OF GUESTS ── */}
        <View style={s.sectionHeader}>
          <MIcon name="account-multiple-outline" size={18} color={ACCENT} />
          <Text style={s.sectionTitle}>3. NUMBER OF GUESTS</Text>
        </View>
        <View style={s.guestRow}>
          <TouchableOpacity
            style={[s.guestBtn, guests <= 1 && s.guestBtnOff]}
            onPress={() => setGuests(g => Math.max(1, g - 1))}
            activeOpacity={0.8}
          >
            <Icon name="minus" size={20} color={TXT} />
          </TouchableOpacity>
          <View style={s.guestNumBox}>
            <Text style={s.guestNum}>{guests}</Text>
          </View>
          <TouchableOpacity
            style={[s.guestBtn, guests >= 20 && s.guestBtnOff]}
            onPress={() => setGuests(g => Math.min(20, g + 1))}
            activeOpacity={0.8}
          >
            <Icon name="plus" size={20} color={TXT} />
          </TouchableOpacity>
        </View>

        {/* ── Table status messages ── */}
        {tablesLoading && (
          <ActivityIndicator color={ACCENT} style={{ marginTop: 24 }} size="small" />
        )}
        {noSlots && (
          <View style={s.msgBox}>
            <Text style={s.msgTxt}>No tables available — try another slot</Text>
          </View>
        )}
        {noTable && (
          <View style={s.msgBox}>
            <Text style={s.msgTxt}>No table fits — try fewer guests</Text>
          </View>
        )}

        {/* ── Summary Card ── */}
        {date && time && selectedTable && (
          <View style={s.summaryCard}>
            <SummaryRow iconName="home"     label="Restaurant" value={restaurant.name} />
            <SummaryRow iconName="calendar" label="Date"       value={fmtDate(date)} />
            <SummaryRow iconName="clock"    label="Time"       value={formatTime(time)} />
            <SummaryRow iconName="users"    label="Guests"     value={`${guests}`} last />
          </View>
        )}

        {/* ── CTA ── */}
        <TouchableOpacity
          style={[s.cta, !canBook && s.ctaOff]}
          onPress={handleBookingRequest}
          disabled={!canBook}
          activeOpacity={0.85}
        >
          {loading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <>
              <Text style={[s.ctaTxt, !canBook && s.ctaTxtOff]}>
                {canBook ? 'Request Reservation' : 'Select Date & Time'}
              </Text>
              {canBook && <Icon name="arrow-right" size={18} color="#fff" />}
            </>
          )}
        </TouchableOpacity>

        {canBook && (
          <View style={s.secureRow}>
            <Icon name="shield" size={14} color={SUB2} />
            <Text style={s.secureTxt}>Your reservation is safe and secure.</Text>
          </View>
        )}

        {/* ── Terms & Conditions ── */}
        <TCSection />

        <View style={{ height: 32 }} />

      </ScrollView>

      <SuccessModal
        visible={successVisible}
        restaurant={restaurant}
        date={date}
        time={time}
        guests={guests}
        onClose={handleSuccessClose}
      />
    </>
  )
}

/* ─── Styles ─────────────────────────────────────────────────────────── */
const s = StyleSheet.create({
  root:   { flex: 1, backgroundColor: BG },
  scroll: { paddingBottom: 40 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingTop: Platform.OS === 'ios' ? 56 : 40,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: TXT },
  headerSub:   { fontSize: 11, color: SUB, letterSpacing: 1, marginTop: 2 },

  restCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: CARD,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: BORDER,
  },
  restImg:      { width: 72, height: 72, borderRadius: 10, backgroundColor: '#2a2a2a' },
  restInfo:     { flex: 1 },
  restName:     { fontSize: 16, fontWeight: '700', color: TXT, marginBottom: 5 },
  restMetaRow:  { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginBottom: 4 },
  restRating:   { fontSize: 11, color: SUB },
  restDot:      { fontSize: 11, color: SUB2 },
  restCuisine:  { fontSize: 11, color: SUB },
  restPrice:    { fontSize: 11, color: SUB },
  restLocRow:   { flexDirection: 'row', alignItems: 'center' },
  restLoc:      { fontSize: 11, color: SUB },

  sectionHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 16, marginTop: 24, marginBottom: 14,
  },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: TXT, letterSpacing: 0.5, flex: 1 },
  changeBtn:    { paddingHorizontal: 12, paddingVertical: 4 },
  changeBtnTxt: { fontSize: 13, color: ACCENT, fontWeight: '600' },

  datesRow:       { paddingHorizontal: 16, gap: 8, paddingBottom: 4 },
  dateCard:       { backgroundColor: CARD, borderRadius: 14, paddingVertical: 14, paddingHorizontal: 14, alignItems: 'center', borderWidth: 1, borderColor: BORDER, minWidth: 64, gap: 2 },
  dateCardActive: { borderColor: ACCENT, borderWidth: 2 },
  dateDay:        { fontSize: 11, fontWeight: '500', color: SUB, letterSpacing: 0.3 },
  dateNum:        { fontSize: 24, fontWeight: '300', color: TXT },
  dateMon:        { fontSize: 11, color: SUB },
  dateTxtActive:  { color: ACCENT },

  timesRow:          { paddingHorizontal: 16, gap: 8, paddingBottom: 4 },
  timeChip:          { backgroundColor: CARD, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 16, borderWidth: 1, borderColor: BORDER, justifyContent: 'center', alignItems: 'center' },
  timeChipActive:    { borderColor: ACCENT, borderWidth: 2 },
  timeChipTxt:       { fontSize: 13, color: SUB, fontWeight: '500' },
  timeChipTxtActive: { color: ACCENT, fontWeight: '700' },

  guestRow:    { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 0 },
  guestBtn:    { width: 56, height: 56, borderRadius: 14, backgroundColor: CARD, borderWidth: 1, borderColor: BORDER, justifyContent: 'center', alignItems: 'center' },
  guestBtnOff: { opacity: 0.25 },
  guestNumBox: { width: 72, alignItems: 'center' },
  guestNum:    { fontSize: 36, fontWeight: '200', color: TXT, letterSpacing: -1, textAlign: 'center' },

  msgBox: { marginHorizontal: 16, marginTop: 20, paddingVertical: 14, paddingHorizontal: 18, borderWidth: 1, borderColor: BORDER, borderRadius: 12, backgroundColor: CARD },
  msgTxt: { fontSize: 13, color: SUB },

  summaryCard:   { marginHorizontal: 16, marginTop: 24, backgroundColor: CARD, borderRadius: 16, borderWidth: 1, borderColor: BORDER, overflow: 'hidden' },
  summaryRow:    { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 15, paddingHorizontal: 18, borderBottomWidth: 1, borderBottomColor: BORDER },
  summaryLeft:   { flexDirection: 'row', alignItems: 'center', gap: 10 },
  summaryLabel:  { fontSize: 14, color: SUB, fontWeight: '400' },
  summaryValue:  { fontSize: 14, fontWeight: '600', color: TXT },

  cta:    { marginHorizontal: 16, marginTop: 28, backgroundColor: ACCENT, borderRadius: 16, paddingVertical: 18, paddingHorizontal: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  ctaOff: { backgroundColor: CARD, borderWidth: 1, borderColor: BORDER },
  ctaTxt:    { color: '#fff', fontSize: 16, fontWeight: '700', letterSpacing: 0.3 },
  ctaTxtOff: { color: SUB2 },

  secureRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 12 },
  secureTxt: { fontSize: 12, color: SUB2 },
})

const sm = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', justifyContent: 'flex-end' },
  card: {
    backgroundColor: '#0d0d0d',
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 36, paddingBottom: Platform.OS === 'ios' ? 52 : 36,
    borderTopWidth: 1, borderColor: BORDER,
    alignItems: 'center', gap: 12,
  },
  tick:          { width: 52, height: 52, borderRadius: 26, borderWidth: 1, borderColor: '#2a4a2a', justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  title:         { fontSize: 22, fontWeight: '700', color: TXT, textAlign: 'center' },
  sub:           { fontSize: 13, color: SUB, textAlign: 'center', lineHeight: 20, fontWeight: '300' },
  boldSub:       { color: TXT, fontWeight: '600' },
  detailRow:     { flexDirection: 'row', alignItems: 'center', marginTop: 8, marginBottom: 8, borderWidth: 1, borderColor: BORDER, borderRadius: 12, overflow: 'hidden', width: '100%' },
  detailItem:    { flex: 1, paddingVertical: 16, alignItems: 'center', gap: 4 },
  detailDivider: { width: 1, height: 36, backgroundColor: BORDER },
  detailLabel:   { fontSize: 9, color: SUB2, letterSpacing: 1.5, textTransform: 'uppercase' },
  detailVal:     { fontSize: 15, fontWeight: '300', color: TXT },
  btn:           { marginTop: 8, backgroundColor: ACCENT, borderRadius: 12, paddingVertical: 14, paddingHorizontal: 48, alignItems: 'center', alignSelf: 'stretch' },
  btnText:       { color: '#fff', fontSize: 15, fontWeight: '700', letterSpacing: 0.3 },
})