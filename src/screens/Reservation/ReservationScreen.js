import React, { useState, useEffect, useRef } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity,
  Alert, ActivityIndicator, ScrollView, Platform,
  Modal, Animated, Dimensions,
} from 'react-native'
import api from '../../services/api'

const { width: SW } = Dimensions.get('window')

/* ─── Color Palette ──────────────────────────────────────────────────── */
const ACCENT = '#E8472A'
const BG     = '#0F0F0F'
const CARD   = '#191919'
const BORDER = '#252525'
const TXT    = '#F0EDE8'
const MUTED  = '#555'
const SUB    = '#888'

/* ─── Date helper: any date → dd-MM-yyyy ─────────────────────────────── */
function fmtDate(raw) {
  if (!raw) return ''
  const d = new Date(raw)
  if (isNaN(d)) return raw
  const dd   = String(d.getDate()).padStart(2, '0')
  const mm   = String(d.getMonth() + 1).padStart(2, '0')
  const yyyy = d.getFullYear()
  return `${dd}-${mm}-${yyyy}`
}

/* ─── Time Picker Dropdown ───────────────────────────────────────────── */
const MINUTES = ['00', '15', '30', '45']

function TimePicker({ value, slots, onChange, locked }) {
  const [open, setOpen] = useState(false)

  // If locked (pre-selected from HomeScreen), show value but disable interaction
  if (locked) {
    return (
      <View style={tp.wrap}>
        <View style={[tp.trigger, tp.triggerLocked]}>
          <View style={tp.triggerLeft}>
            <Text style={tp.triggerMeta}>TIME SELECTED</Text>
            <Text style={tp.triggerVal}>{value}</Text>
          </View>
          {/* Green check badge */}
          <View style={tp.lockedBadge}>
            <Text style={tp.lockedBadgeTxt}>✓ Set</Text>
          </View>
        </View>
        <Text style={tp.lockedHint}>Time was selected from the previous screen. Tap below to change.</Text>
        <TouchableOpacity
          style={tp.changeBtn}
          onPress={() => {
            // Allow user to override the pre-selected time
            // We pass null back to unlock
            onChange(null)
          }}
          activeOpacity={0.75}
        >
          <Text style={tp.changeBtnTxt}>Change Time</Text>
        </TouchableOpacity>
      </View>
    )
  }

  // derive hour / minute from current value
  const parts = (value || '').split(':')
  const selH  = parts[0] || null
  const selM  = parts[1] || '00'

  // unique sorted hours from slots
  const hours = [...new Set(slots.map(s => s.split(':')[0]))].sort()

  const select = (h, m) => { onChange(`${h}:${m}`); setOpen(false) }

  return (
    <View style={tp.wrap}>
      {/* ── Trigger ── */}
      <TouchableOpacity
        style={[tp.trigger, open && tp.triggerOpen]}
        onPress={() => setOpen(v => !v)}
        activeOpacity={0.8}
      >
        <View style={tp.triggerLeft}>
          <Text style={tp.triggerMeta}>CHOOSE TIME</Text>
          <Text style={[tp.triggerVal, !value && tp.triggerPlaceholder]}>
            {value || 'Select a time slot'}
          </Text>
        </View>
        <View style={[tp.chevron, open && tp.chevronUp]}>
          <View style={tp.chevronBar1} />
          <View style={tp.chevronBar2} />
        </View>
      </TouchableOpacity>

      {/* ── Dropdown Panel ── */}
      {open && (
        <View style={tp.panel}>

          {/* Hour row */}
          <Text style={tp.colHead}>HOUR</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={tp.hourScroll}>
            <View style={tp.hourRow}>
              {hours.map(h => {
                const active = h === selH
                return (
                  <TouchableOpacity
                    key={h}
                    style={[tp.hourChip, active && tp.hourChipActive]}
                    onPress={() => select(h, selM)}
                  >
                    <Text style={[tp.hourChipTxt, active && tp.hourChipTxtActive]}>{h}</Text>
                  </TouchableOpacity>
                )
              })}
            </View>
          </ScrollView>

          {/* Minute row — only show if hour selected */}
          {selH && (
            <>
              <View style={tp.separator} />
              <Text style={tp.colHead}>MINUTE</Text>
              <View style={tp.minRow}>
                {MINUTES.map(m => {
                  const exists = slots.includes(`${selH}:${m}`)
                  const active = m === selM && exists
                  return (
                    <TouchableOpacity
                      key={m}
                      style={[tp.minChip, active && tp.minChipActive, !exists && tp.minChipDisabled]}
                      onPress={() => exists && select(selH, m)}
                      disabled={!exists}
                    >
                      <Text style={[tp.minChipTxt, active && tp.minChipTxtActive, !exists && tp.minChipTxtDisabled]}>
                        :{m}
                      </Text>
                    </TouchableOpacity>
                  )
                })}
              </View>
            </>
          )}

          {/* Quick popular slots */}
          <View style={tp.separator} />
          <Text style={tp.colHead}>POPULAR</Text>
          <View style={tp.quickRow}>
            {['13:00', '19:00', '20:00', '21:00'].filter(s => slots.includes(s)).map(slot => {
              const active = slot === value
              return (
                <TouchableOpacity
                  key={slot}
                  style={[tp.quickChip, active && tp.quickActive]}
                  onPress={() => select(slot.split(':')[0], slot.split(':')[1])}
                >
                  <Text style={[tp.quickTxt, active && tp.quickTxtActive]}>{slot}</Text>
                </TouchableOpacity>
              )
            })}
          </View>
        </View>
      )}
    </View>
  )
}

const tp = StyleSheet.create({
  wrap: { marginHorizontal: 20 },

  trigger: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: CARD, borderRadius: 14, borderWidth: 1, borderColor: BORDER,
    paddingHorizontal: 18, paddingVertical: 16,
  },
  triggerOpen:   { borderColor: ACCENT, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  triggerLocked: { borderColor: '#2a4a2a', backgroundColor: '#141e14' },
  triggerLeft:   { gap: 4 },
  triggerMeta:   { fontSize: 9, fontWeight: '700', color: ACCENT, letterSpacing: 1.4 },
  triggerVal:    { fontSize: 17, fontWeight: '800', color: TXT, letterSpacing: -0.3 },
  triggerPlaceholder: { color: MUTED, fontWeight: '500', fontSize: 14 },

  lockedBadge: {
    backgroundColor: '#1a3a1a', borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 5,
    borderWidth: 1, borderColor: '#2a5a2a',
  },
  lockedBadgeTxt: { fontSize: 12, fontWeight: '700', color: '#4CAF50' },
  lockedHint: {
    fontSize: 11, color: MUTED, marginTop: 8,
    paddingHorizontal: 4, lineHeight: 16,
  },
  changeBtn: {
    marginTop: 8, alignSelf: 'flex-start',
    paddingHorizontal: 14, paddingVertical: 7,
    borderRadius: 8, borderWidth: 1, borderColor: BORDER,
    backgroundColor: '#1e1e1e',
  },
  changeBtnTxt: { fontSize: 12, fontWeight: '600', color: SUB },

  chevron:     { width: 22, height: 22, justifyContent: 'center', alignItems: 'center', gap: 0 },
  chevronBar1: { width: 9, height: 1.5, backgroundColor: SUB, borderRadius: 2, transform: [{ rotate: '45deg' }, { translateX: 3 }] },
  chevronBar2: { width: 9, height: 1.5, backgroundColor: SUB, borderRadius: 2, transform: [{ rotate: '-45deg' }, { translateX: -3 }] },
  chevronUp:   {},

  panel: {
    backgroundColor: '#141414', borderWidth: 1, borderTopWidth: 0,
    borderColor: ACCENT, borderBottomLeftRadius: 14, borderBottomRightRadius: 14,
    paddingBottom: 14, overflow: 'hidden',
  },
  colHead: {
    fontSize: 9, fontWeight: '700', color: MUTED,
    letterSpacing: 1.4, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 8,
  },
  separator: { height: 1, backgroundColor: BORDER, marginHorizontal: 16, marginTop: 8 },

  hourScroll: { paddingBottom: 4 },
  hourRow:    { flexDirection: 'row', gap: 8, paddingHorizontal: 16 },
  hourChip: {
    width: 52, height: 44, borderRadius: 10, justifyContent: 'center', alignItems: 'center',
    backgroundColor: '#1e1e1e', borderWidth: 1, borderColor: BORDER,
  },
  hourChipActive:    { backgroundColor: ACCENT + '22', borderColor: ACCENT },
  hourChipTxt:       { fontSize: 16, fontWeight: '700', color: MUTED },
  hourChipTxtActive: { color: ACCENT },

  minRow:           { flexDirection: 'row', gap: 10, paddingHorizontal: 16 },
  minChip: {
    flex: 1, height: 44, borderRadius: 10, justifyContent: 'center', alignItems: 'center',
    backgroundColor: '#1e1e1e', borderWidth: 1, borderColor: BORDER,
  },
  minChipActive:      { backgroundColor: ACCENT + '22', borderColor: ACCENT },
  minChipDisabled:    { opacity: 0.25 },
  minChipTxt:         { fontSize: 15, fontWeight: '700', color: MUTED },
  minChipTxtActive:   { color: ACCENT },
  minChipTxtDisabled: { color: MUTED },

  quickRow:       { flexDirection: 'row', gap: 8, paddingHorizontal: 16, flexWrap: 'wrap' },
  quickChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    backgroundColor: '#1e1e1e', borderWidth: 1, borderColor: BORDER,
  },
  quickActive:    { backgroundColor: ACCENT + '22', borderColor: ACCENT },
  quickTxt:       { fontSize: 13, fontWeight: '600', color: SUB },
  quickTxtActive: { color: ACCENT, fontWeight: '700' },
})

/* ─── Success Modal ──────────────────────────────────────────────────── */
function SuccessModal({ visible, restaurant, date, time, guests, table, onClose }) {
  const scale   = useRef(new Animated.Value(0.7)).current
  const opacity = useRef(new Animated.Value(0)).current

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(scale,   { toValue: 1, useNativeDriver: true, tension: 80, friction: 9 }),
        Animated.timing(opacity, { toValue: 1, duration: 220, useNativeDriver: true }),
      ]).start()
    } else {
      scale.setValue(0.7)
      opacity.setValue(0)
    }
  }, [visible])

  return (
    <Modal transparent visible={visible} animationType="none" statusBarTranslucent>
      <Animated.View style={[sm.backdrop, { opacity }]}>
        <Animated.View style={[sm.card, { transform: [{ scale }] }]}>

          {/* tick */}
          <View style={sm.iconWrap}>
            <View style={sm.iconCircle}>
              <Text style={sm.iconTick}>✓</Text>
            </View>
          </View>

          <Text style={sm.title}>Request Sent!</Text>
          <Text style={sm.sub}>
            Your reservation at{' '}
            <Text style={sm.bold}>{restaurant?.name}</Text> is pending approval.
          </Text>

          <View style={sm.pillRow}>
            <Pill label="Date"   value={fmtDate(date)} />
            <Pill label="Time"   value={time} />
            <Pill label="Guests" value={`${guests} guests`} />
            {table && <Pill label="Table" value={`T-${table.tableNumber}`} />}
          </View>

          <Text style={sm.note}>
            You'll be notified once the restaurant approves or declines your request.
          </Text>

          <TouchableOpacity style={sm.btn} onPress={onClose} activeOpacity={0.85}>
            <Text style={sm.btnText}>Done</Text>
          </TouchableOpacity>

        </Animated.View>
      </Animated.View>
    </Modal>
  )
}

function Pill({ label, value }) {
  return (
    <View style={sm.pill}>
      <Text style={sm.pillLabel}>{label}</Text>
      <Text style={sm.pillText}>{value}</Text>
    </View>
  )
}

/* ─── Main Screen ────────────────────────────────────────────────────── */
export default function ReservationScreen({ route, navigation }) {
  const { restaurant, preSelectedTime } = route.params

  const [date, setDate]                     = useState('')
  const [time, setTime]                     = useState(preSelectedTime || '')
  const [guests, setGuests]                 = useState(2)
  const [loading, setLoading]               = useState(false)
  const [tables, setTables]                 = useState([])
  const [selectedTable, setSelectedTable]   = useState(null)
  const [tablesLoading, setTablesLoading]   = useState(false)
  const [successVisible, setSuccessVisible] = useState(false)

  // Track whether the time is currently "locked" (came pre-selected from HomeScreen)
  // If user taps "Change Time", we unlock it so they can pick manually
  const [timeLocked, setTimeLocked] = useState(!!preSelectedTime)

  const generateTimeSlots = () => {
    const openHour  = parseInt(restaurant.openingTime?.split(':')[0]  || 12)
    const closeHour = parseInt(restaurant.closingTime?.split(':')[0]  || 23)
    const slots = []
    for (let i = openHour; i <= closeHour; i++) {
      const hour = i.toString().padStart(2, '0')
      slots.push(`${hour}:00`)
      if (i !== closeHour) slots.push(`${hour}:30`)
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
  }, [])

  useEffect(() => {
    if (date && time) fetchAvailableTables()
  }, [date, time])

  const fetchAvailableTables = async () => {
    try {
      setTablesLoading(true)
      setSelectedTable(null)
      const res = await api.get(`/tables/available/${restaurant.id}?date=${date}&time=${time}`)
      setTables(res.data.tables || [])
    } catch {
      setTables([])
    } finally {
      setTablesLoading(false)
    }
  }

  const handleBookingRequest = async () => {
    if (!date || !time || !selectedTable) {
      Alert.alert('Incomplete', 'Please select date, time, and a table.')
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

  // Called by TimePicker when user taps "Change Time"
  const handleTimeChange = (newTime) => {
    if (newTime === null) {
      // Unlock — user wants to manually pick
      setTimeLocked(false)
      setTime('')
    } else {
      setTime(newTime)
    }
  }

  const days    = getNext7Days()
  const canBook = date && time && selectedTable && !loading

  return (
    <>
      <ScrollView style={s.root} showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>

        {/* ── Header ── */}
        <View style={s.hero}>
          <View style={s.heroMonogram}>
            <Text style={s.heroLetter}>{restaurant.name?.charAt(0) ?? 'R'}</Text>
          </View>
          <Text style={s.heroName}>{restaurant.name}</Text>
          <Text style={s.heroLocation}>{restaurant.location}</Text>
          <View style={s.heroBadge}>
            <Text style={s.heroBadgeText}>
              {restaurant.openingTime} — {restaurant.closingTime}
            </Text>
          </View>
        </View>

        {/* ── Date ── */}
        <SectionTitle label="Pick a Date" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.datesRow}>
          {days.map(day => (
            <TouchableOpacity
              key={day.value}
              style={[s.dateCard, date === day.value && s.dateCardActive]}
              onPress={() => {
                setDate(day.value)
                // Don't reset time if it's locked (pre-selected)
                if (!timeLocked) setTime('')
              }}
              activeOpacity={0.8}
            >
              <Text style={[s.dateDay, date === day.value && s.dateTxtActive]}>{day.displayDay}</Text>
              <Text style={[s.dateNum, date === day.value && s.dateTxtActive]}>{day.dayNum}</Text>
              <Text style={[s.dateMon, date === day.value && s.dateTxtActive]}>{day.mon}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* ── Time — shows locked state if pre-selected, picker if not ── */}
        <SectionTitle label="Choose Time" />
        <TimePicker
          value={time}
          slots={timeSlots}
          onChange={handleTimeChange}
          locked={timeLocked}
        />

        {/* ── Guests ── */}
        <SectionTitle label="Guests" />
        <View style={s.guestRow}>
          <TouchableOpacity
            style={[s.guestBtn, guests <= 1 && s.guestBtnOff]}
            onPress={() => setGuests(g => Math.max(1, g - 1))}
            activeOpacity={0.8}
          >
            <Text style={s.guestBtnTxt}>−</Text>
          </TouchableOpacity>
          <View style={s.guestCenter}>
            <Text style={s.guestNum}>{guests}</Text>
            <Text style={s.guestSub}>{guests === 1 ? 'guest' : 'guests'}</Text>
          </View>
          <TouchableOpacity
            style={[s.guestBtn, guests >= 20 && s.guestBtnOff]}
            onPress={() => setGuests(g => Math.min(20, g + 1))}
            activeOpacity={0.8}
          >
            <Text style={s.guestBtnTxt}>+</Text>
          </TouchableOpacity>
        </View>

        {/* ── Tables ── */}
        {date && time && (
          <>
            <SectionTitle label="Select Table" />
            {tablesLoading ? (
              <ActivityIndicator color={ACCENT} style={{ marginVertical: 24 }} />
            ) : tables.length === 0 ? (
              <View style={s.emptyBox}>
                <Text style={s.emptyTitle}>No tables available</Text>
                <Text style={s.emptySub}>Try a different date or time slot</Text>
              </View>
            ) : (
              <>
                <View style={s.availBadge}>
                  <View style={s.availDot} />
                  <Text style={s.availTxt}>{tables.length} tables available for {time}</Text>
                </View>
                <View style={s.tableGrid}>
                  {tables.map(table => {
                    const tooSmall   = table.capacity < guests
                    const isSelected = selectedTable?.id === table.id
                    return (
                      <TouchableOpacity
                        key={table.id}
                        style={[s.tableCard, isSelected && s.tableCardOn, tooSmall && s.tableCardDim]}
                        onPress={() => {
                          if (tooSmall) {
                            Alert.alert('Too Small', `Table fits ${table.capacity} guests, you need ${guests}.`)
                            return
                          }
                          setSelectedTable(table)
                        }}
                        activeOpacity={0.8}
                      >
                        <Text style={[s.tableNum, isSelected && s.tableNumOn]}>{table.tableNumber}</Text>
                        <Text style={[s.tableSeats, isSelected && s.tableSeatsOn]}>
                          {table.capacity} guests
                        </Text>
                        {tooSmall && <Text style={s.tableTooSmall}>small</Text>}
                        {isSelected && <View style={s.tableCheck}><Text style={s.tableCheckTxt}>✓</Text></View>}
                      </TouchableOpacity>
                    )
                  })}
                </View>
              </>
            )}
          </>
        )}

        {/* ── Summary ── */}
        {date && time && selectedTable ? (
          <View style={s.summary}>
            <Text style={s.summaryHeader}>Booking Summary</Text>
            <View style={s.summaryDivider} />
            <SummaryRow label="Restaurant" value={restaurant.name} />
            <SummaryRow label="Date"       value={fmtDate(date)} />
            <SummaryRow label="Time"       value={time} />
            <SummaryRow label="Guests"     value={`${guests} ${guests === 1 ? 'person' : 'people'}`} />
            <SummaryRow label="Table"      value={`T-${selectedTable.tableNumber} (${selectedTable.capacity} guests)`} />
          </View>
        ) : (
          <View style={s.summaryEmpty}>
            <Text style={s.summaryEmptyTxt}>Select date, time and table{'\n'}to see your booking summary.</Text>
          </View>
        )}

        {/* ── CTA ── */}
        <TouchableOpacity
          style={[s.cta, !canBook && s.ctaOff]}
          onPress={handleBookingRequest}
          disabled={!canBook}
          activeOpacity={0.85}
        >
          {loading
            ? <ActivityIndicator color="#fff" size="small" />
            : <Text style={s.ctaTxt}>Send Reservation Request</Text>
          }
        </TouchableOpacity>

      </ScrollView>

      {/* ── Success Modal ── */}
      <SuccessModal
        visible={successVisible}
        restaurant={restaurant}
        date={date}
        time={time}
        guests={guests}
        table={selectedTable}
        onClose={handleSuccessClose}
      />
    </>
  )
}

function SectionTitle({ label }) {
  return <Text style={s.sectionLabel}>{label}</Text>
}

function SummaryRow({ label, value }) {
  return (
    <View style={s.summaryRow}>
      <Text style={s.summaryLabel}>{label}</Text>
      <Text style={s.summaryValue}>{value}</Text>
    </View>
  )
}

/* ─── Styles ─────────────────────────────────────────────────────────── */
const s = StyleSheet.create({
  root:   { flex: 1, backgroundColor: BG },
  scroll: { paddingBottom: 60 },

  hero: {
    paddingTop: Platform.OS === 'ios' ? 64 : 48,
    paddingBottom: 32, paddingHorizontal: 24,
    alignItems: 'center',
    borderBottomWidth: 1, borderBottomColor: BORDER,
    backgroundColor: '#141414',
  },
  heroMonogram: {
    width: 72, height: 72, borderRadius: 22,
    backgroundColor: '#1f1f1f',
    borderWidth: 1, borderColor: ACCENT + '55',
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 16,
    shadowColor: ACCENT, shadowOpacity: 0.3, shadowRadius: 18, shadowOffset: { width: 0, height: 4 },
  },
  heroLetter:   { fontSize: 32, fontWeight: '900', color: ACCENT },
  heroName:     { fontSize: 22, fontWeight: '800', color: TXT, letterSpacing: -0.4, textAlign: 'center' },
  heroLocation: { fontSize: 13, color: SUB, marginTop: 4, textAlign: 'center' },
  heroBadge: {
    marginTop: 12, backgroundColor: '#252525',
    borderRadius: 20, paddingHorizontal: 14, paddingVertical: 5,
    borderWidth: 1, borderColor: BORDER,
  },
  heroBadgeText: { fontSize: 12, color: SUB, fontWeight: '500' },

  sectionLabel: {
    fontSize: 11, fontWeight: '700', color: ACCENT,
    letterSpacing: 1.6, textTransform: 'uppercase',
    marginTop: 32, marginBottom: 14, paddingHorizontal: 20,
  },

  datesRow: { paddingHorizontal: 20, gap: 10, paddingBottom: 4 },
  dateCard: {
    backgroundColor: CARD, borderRadius: 14,
    paddingVertical: 14, paddingHorizontal: 18,
    alignItems: 'center', borderWidth: 1, borderColor: BORDER,
    minWidth: 68, gap: 2,
  },
  dateCardActive: { backgroundColor: ACCENT, borderColor: ACCENT },
  dateDay:        { fontSize: 10, fontWeight: '700', color: MUTED, letterSpacing: 0.5 },
  dateNum:        { fontSize: 22, fontWeight: '900', color: TXT, letterSpacing: -0.5 },
  dateMon:        { fontSize: 10, color: MUTED },
  dateTxtActive:  { color: '#fff' },

  guestRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, gap: 32 },
  guestBtn: {
    width: 50, height: 50, borderRadius: 15, backgroundColor: ACCENT,
    justifyContent: 'center', alignItems: 'center',
    shadowColor: ACCENT, shadowOpacity: 0.4, shadowRadius: 10, shadowOffset: { width: 0, height: 3 },
  },
  guestBtnOff: { backgroundColor: '#222', shadowOpacity: 0 },
  guestBtnTxt: { color: '#fff', fontSize: 24, fontWeight: '700', lineHeight: 28 },
  guestCenter: { alignItems: 'center', gap: 2 },
  guestNum:    { fontSize: 36, fontWeight: '900', color: TXT, letterSpacing: -1 },
  guestSub:    { fontSize: 12, color: MUTED },

  availBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    marginHorizontal: 20, marginBottom: 14,
    backgroundColor: '#1a2a1a', borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 10,
    borderWidth: 1, borderColor: '#2a3a2a',
  },
  availDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#4CAF50' },
  availTxt: { fontSize: 13, fontWeight: '600', color: '#88cc88' },

  tableGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 20 },
  tableCard: {
    backgroundColor: CARD, borderRadius: 14,
    padding: 16, alignItems: 'center',
    borderWidth: 1, borderColor: BORDER,
    width: (SW - 64) / 3, position: 'relative',
  },
  tableCardOn:  { backgroundColor: ACCENT + '22', borderColor: ACCENT },
  tableCardDim: { opacity: 0.35 },
  tableNum:     { fontSize: 16, fontWeight: '900', color: TXT, marginBottom: 4 },
  tableNumOn:   { color: ACCENT },
  tableSeats:   { fontSize: 11, fontWeight: '600', color: MUTED },
  tableSeatsOn: { color: ACCENT + 'cc' },
  tableTooSmall:{ fontSize: 9, fontWeight: '700', color: '#555', marginTop: 3, textTransform: 'uppercase' },
  tableCheck: {
    position: 'absolute', top: 6, right: 6,
    width: 18, height: 18, borderRadius: 9,
    backgroundColor: ACCENT,
    justifyContent: 'center', alignItems: 'center',
  },
  tableCheckTxt: { fontSize: 10, color: '#fff', fontWeight: '800' },

  emptyBox: {
    backgroundColor: CARD, borderRadius: 16,
    padding: 32, alignItems: 'center',
    marginHorizontal: 20, borderWidth: 1, borderColor: BORDER,
  },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: TXT },
  emptySub:   { fontSize: 13, color: MUTED, marginTop: 4 },

  summary: {
    backgroundColor: CARD, borderRadius: 20,
    padding: 20, marginHorizontal: 20, marginTop: 32,
    borderWidth: 1, borderColor: BORDER,
  },
  summaryHeader: {
    fontSize: 10, fontWeight: '700', color: ACCENT,
    textTransform: 'uppercase', letterSpacing: 1.6,
  },
  summaryDivider: { height: 1, backgroundColor: BORDER, marginVertical: 14 },
  summaryRow: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', marginBottom: 10,
  },
  summaryLabel: { fontSize: 13, color: MUTED },
  summaryValue: { fontSize: 13, fontWeight: '700', color: TXT },

  summaryEmpty: {
    backgroundColor: CARD, borderRadius: 20,
    padding: 28, marginHorizontal: 20, marginTop: 32,
    borderWidth: 1, borderColor: BORDER, alignItems: 'center',
  },
  summaryEmptyTxt: { fontSize: 13, color: MUTED, textAlign: 'center', lineHeight: 21 },

  cta: {
    backgroundColor: ACCENT, borderRadius: 16,
    paddingVertical: 18, marginHorizontal: 20, marginTop: 24,
    alignItems: 'center',
    shadowColor: ACCENT, shadowOpacity: 0.45,
    shadowRadius: 16, shadowOffset: { width: 0, height: 6 },
  },
  ctaOff: { backgroundColor: '#222', shadowOpacity: 0 },
  ctaTxt: { color: '#fff', fontSize: 16, fontWeight: '800', letterSpacing: 0.2 },
})

/* ─── Modal Styles ───────────────────────────────────────────────────── */
const sm = StyleSheet.create({
  backdrop: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24,
  },
  card: {
    backgroundColor: '#181818', borderRadius: 28,
    padding: 28, width: '100%',
    borderWidth: 1, borderColor: '#2a2a2a',
    alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.6,
    shadowRadius: 40, shadowOffset: { width: 0, height: 12 },
  },
  iconWrap:   { marginBottom: 18 },
  iconCircle: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: '#1a3a1a',
    borderWidth: 1.5, borderColor: '#4CAF50',
    justifyContent: 'center', alignItems: 'center',
    shadowColor: '#4CAF50', shadowOpacity: 0.35,
    shadowRadius: 20, shadowOffset: { width: 0, height: 0 },
  },
  iconTick: { fontSize: 32, color: '#4CAF50' },
  title:    { fontSize: 24, fontWeight: '900', color: '#F0EDE8', letterSpacing: -0.4, marginBottom: 8 },
  sub:      { fontSize: 14, color: '#888', textAlign: 'center', lineHeight: 21, marginBottom: 20 },
  bold:     { color: '#F0EDE8', fontWeight: '700' },
  note:     { fontSize: 12, color: '#555', textAlign: 'center', lineHeight: 18, marginTop: 16, marginBottom: 24 },

  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  pill: {
    alignItems: 'center', gap: 2,
    backgroundColor: '#222', borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 9,
    borderWidth: 1, borderColor: '#2e2e2e',
  },
  pillLabel: { fontSize: 9, fontWeight: '700', color: MUTED, letterSpacing: 1, textTransform: 'uppercase' },
  pillText:  { fontSize: 13, fontWeight: '700', color: '#ccc' },

  btn: {
    backgroundColor: ACCENT, borderRadius: 14,
    paddingVertical: 15, width: '100%', alignItems: 'center',
    shadowColor: ACCENT, shadowOpacity: 0.4,
    shadowRadius: 12, shadowOffset: { width: 0, height: 4 },
  },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
})