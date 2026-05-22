import React, { useState, useEffect, useRef } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity,
  Alert, ActivityIndicator, ScrollView, Platform,
  Modal, Animated, Dimensions,
} from 'react-native'
import api from '../../services/api'

const { width: SW } = Dimensions.get('window')

/* ─── Color Palette ──────────────────────────────────────────────────── */
const ACCENT  = '#E8472A'
const BG      = '#000000'
const CARD    = '#0a0a0a'
const BORDER  = '#181818'
const TXT     = '#F0EDE8'
const MUTED   = '#3a3a3a'
const SUB     = '#666'
const SUB2    = '#444'

/* ─── Date helper ────────────────────────────────────────────────────── */
function fmtDate(raw) {
  if (!raw) return ''
  const d = new Date(raw)
  if (isNaN(d)) return raw
  const dd   = String(d.getDate()).padStart(2, '0')
  const mm   = String(d.getMonth() + 1).padStart(2, '0')
  const yyyy = d.getFullYear()
  return `${dd}-${mm}-${yyyy}`
}

/* ─── Time Picker ────────────────────────────────────────────────────── */
const MINUTES = ['00', '15', '30', '45']

function TimePicker({ value, slots, onChange, locked }) {
  const [open, setOpen] = useState(false)

  if (locked) {
    return (
      <View style={tp.wrap}>
        <View style={tp.lockedRow}>
          <Text style={tp.lockedVal}>{value}</Text>
          <TouchableOpacity onPress={() => onChange(null)} style={tp.changeBtn}>
            <Text style={tp.changeBtnTxt}>change</Text>
          </TouchableOpacity>
        </View>
      </View>
    )
  }

  const parts = (value || '').split(':')
  const selH  = parts[0] || null
  const selM  = parts[1] || '00'
  const hours = [...new Set(slots.map(s => s.split(':')[0]))].sort()
  const select = (h, m) => { onChange(`${h}:${m}`); setOpen(false) }

  return (
    <View style={tp.wrap}>
      <TouchableOpacity
        style={[tp.trigger, open && tp.triggerOpen]}
        onPress={() => setOpen(v => !v)}
        activeOpacity={0.8}
      >
        <Text style={[tp.triggerVal, !value && tp.triggerPlaceholder]}>
          {value || 'select time'}
        </Text>
        <Text style={[tp.chevronTxt, open && { color: ACCENT }]}>↓</Text>
      </TouchableOpacity>

      {open && (
        <View style={tp.panel}>
          <Text style={tp.colHead}>hour</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={tp.hourRow}>
              {hours.map(h => {
                const active = h === selH
                return (
                  <TouchableOpacity
                    key={h}
                    style={[tp.chip, active && tp.chipActive]}
                    onPress={() => select(h, selM)}
                  >
                    <Text style={[tp.chipTxt, active && tp.chipTxtActive]}>{h}</Text>
                  </TouchableOpacity>
                )
              })}
            </View>
          </ScrollView>

          {selH && (
            <>
              <Text style={[tp.colHead, { marginTop: 12 }]}>minute</Text>
              <View style={tp.minRow}>
                {MINUTES.map(m => {
                  const exists = slots.includes(`${selH}:${m}`)
                  const active = m === selM && exists
                  return (
                    <TouchableOpacity
                      key={m}
                      style={[tp.chip, tp.minChip, active && tp.chipActive, !exists && tp.chipDisabled]}
                      onPress={() => exists && select(selH, m)}
                      disabled={!exists}
                    >
                      <Text style={[tp.chipTxt, active && tp.chipTxtActive, !exists && tp.chipTxtDisabled]}>
                        :{m}
                      </Text>
                    </TouchableOpacity>
                  )
                })}
              </View>
            </>
          )}
        </View>
      )}
    </View>
  )
}

const tp = StyleSheet.create({
  wrap: { marginHorizontal: 24 },

  lockedRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: BORDER,
  },
  lockedVal: { fontSize: 22, fontWeight: '300', color: TXT, letterSpacing: 1 },

  trigger: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: BORDER,
  },
  triggerOpen: { borderBottomColor: ACCENT },
  triggerVal:  { fontSize: 22, fontWeight: '300', color: TXT, letterSpacing: 0.5 },
  triggerPlaceholder: { color: SUB2, fontSize: 15, fontWeight: '300' },
  chevronTxt: { fontSize: 14, color: SUB, fontWeight: '300' },

  changeBtn: { paddingHorizontal: 12, paddingVertical: 6 },
  changeBtnTxt: { fontSize: 11, color: SUB, letterSpacing: 0.5 },

  panel: {
    backgroundColor: CARD, marginTop: 1,
    borderWidth: 1, borderColor: BORDER,
    borderRadius: 12, padding: 16, paddingBottom: 12,
  },
  colHead: {
    fontSize: 9, color: SUB2, letterSpacing: 2,
    textTransform: 'uppercase', marginBottom: 10,
  },

  hourRow: { flexDirection: 'row', gap: 6 },
  minRow:  { flexDirection: 'row', gap: 6 },

  chip: {
    width: 48, height: 38, borderRadius: 8,
    justifyContent: 'center', alignItems: 'center',
    backgroundColor: '#0d0d0d', borderWidth: 1, borderColor: BORDER,
  },
  minChip:        { flex: 1 },
  chipActive:     { backgroundColor: '#0d0d0d', borderColor: ACCENT },
  chipDisabled:   { opacity: 0.2 },
  chipTxt:        { fontSize: 14, fontWeight: '400', color: SUB },
  chipTxtActive:  { color: ACCENT, fontWeight: '600' },
  chipTxtDisabled:{ color: MUTED },
})

/* ─── Success Modal ──────────────────────────────────────────────────── */
function SuccessModal({ visible, restaurant, date, time, guests, onClose }) {
  const opacity = useRef(new Animated.Value(0)).current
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

          {/* Tick */}
          <View style={sm.tick}>
            <Text style={sm.tickText}>✓</Text>
          </View>

          <Text style={sm.title}>request sent</Text>

          <Text style={sm.sub}>
            pending approval from{'\n'}
            <Text style={sm.boldSub}>{restaurant?.name}</Text>
          </Text>

          {/* Minimal detail row */}
          <View style={sm.detailRow}>
            <View style={sm.detailItem}>
              <Text style={sm.detailLabel}>date</Text>
              <Text style={sm.detailVal}>{fmtDate(date)}</Text>
            </View>
            <View style={sm.detailDivider} />
            <View style={sm.detailItem}>
              <Text style={sm.detailLabel}>time</Text>
              <Text style={sm.detailVal}>{time}</Text>
            </View>
            <View style={sm.detailDivider} />
            <View style={sm.detailItem}>
              <Text style={sm.detailLabel}>guests</Text>
              <Text style={sm.detailVal}>{guests}</Text>
            </View>
          </View>

          <TouchableOpacity style={sm.btn} onPress={onClose} activeOpacity={0.85}>
            <Text style={sm.btnText}>done</Text>
          </TouchableOpacity>

        </Animated.View>
      </Animated.View>
    </Modal>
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
  const [timeLocked, setTimeLocked]         = useState(!!preSelectedTime)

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
      Alert.alert('Incomplete', 'Please select date and time. No suitable table found.')
      return
    }
    try {
      setLoading(true)
      await api.post('/reservations', {
        restaurantId: restaurant.id,
        date, time, guests,
        tableId: selectedTable.id,   // silently sent, not shown in UI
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

  const handleTimeChange = (newTime) => {
    if (newTime === null) { setTimeLocked(false); setTime('') }
    else setTime(newTime)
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
          <Text style={s.restaurantName}>{restaurant.name}</Text>
          <Text style={s.restaurantMeta}>{restaurant.location}</Text>
        </View>

        {/* ── Date ── */}
        <Label text="date" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.datesRow}>
          {days.map(day => (
            <TouchableOpacity
              key={day.value}
              style={[s.dateCard, date === day.value && s.dateCardActive]}
              onPress={() => { setDate(day.value); if (!timeLocked) setTime('') }}
              activeOpacity={0.8}
            >
              <Text style={[s.dateDay, date === day.value && s.dateTxtActive]}>{day.displayDay}</Text>
              <Text style={[s.dateNum, date === day.value && s.dateTxtActive]}>{day.dayNum}</Text>
              <Text style={[s.dateMon, date === day.value && s.dateTxtActive]}>{day.mon}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* ── Time ── */}
        <Label text="time" />
        <TimePicker
          value={time}
          slots={timeSlots}
          onChange={handleTimeChange}
          locked={timeLocked}
        />

        {/* ── Guests ── */}
        <Label text="guests" />
        <View style={s.guestRow}>
          <TouchableOpacity
            style={[s.guestBtn, guests <= 1 && s.guestBtnOff]}
            onPress={() => setGuests(g => Math.max(1, g - 1))}
            activeOpacity={0.8}
          >
            <Text style={s.guestBtnTxt}>−</Text>
          </TouchableOpacity>
          <Text style={s.guestNum}>{guests}</Text>
          <TouchableOpacity
            style={[s.guestBtn, guests >= 20 && s.guestBtnOff]}
            onPress={() => setGuests(g => Math.min(20, g + 1))}
            activeOpacity={0.8}
          >
            <Text style={s.guestBtnTxt}>+</Text>
          </TouchableOpacity>
        </View>

        {/* ── Table status (no details shown) ── */}
        {tablesLoading && (
          <ActivityIndicator color={ACCENT} style={{ marginTop: 28 }} size="small" />
        )}
        {noSlots && (
          <View style={s.msgBox}>
            <Text style={s.msgTxt}>no tables available — try another slot</Text>
          </View>
        )}
        {noTable && (
          <View style={s.msgBox}>
            <Text style={s.msgTxt}>no table fits — try fewer guests</Text>
          </View>
        )}

        {/* ── Summary — no table info ── */}
        {date && time && selectedTable ? (
          <View style={s.summary}>
            <Row label="restaurant" value={restaurant.name} />
            <Row label="date"       value={fmtDate(date)} />
            <Row label="time"       value={time} />
            <Row label="guests"     value={`${guests}`} />
          </View>
        ) : (
          date && time && !tablesLoading && !noSlots && (
            <View style={s.summaryEmpty}>
              <Text style={s.summaryEmptyTxt}>select date + time to confirm</Text>
            </View>
          )
        )}

        {/* ── CTA ── */}
        <TouchableOpacity
          style={[s.cta, !canBook && s.ctaOff]}
          onPress={handleBookingRequest}
          disabled={!canBook}
          activeOpacity={0.85}
        >
          {loading
            ? <ActivityIndicator color={BG} size="small" />
            : <Text style={[s.ctaTxt, !canBook && s.ctaTxtOff]}>
                {canBook ? 'request reservation' : 'select date & time'}
              </Text>
          }
        </TouchableOpacity>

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

function Label({ text }) {
  return <Text style={s.label}>{text}</Text>
}

function Row({ label, value }) {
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
  scroll: { paddingBottom: 80 },

  header: {
    paddingTop: Platform.OS === 'ios' ? 20 : 16,
    paddingBottom: 32, paddingHorizontal: 24,
    borderBottomWidth: 1, borderBottomColor: BORDER,
  },
  restaurantName: {
    fontSize: 26, fontWeight: '300', color: TXT,
    letterSpacing: -0.5, marginBottom: 4,
  },
  restaurantMeta: { fontSize: 12, color: SUB, letterSpacing: 0.3 },

  label: {
    fontSize: 9, color: SUB2, letterSpacing: 2.5,
    textTransform: 'uppercase',
    marginTop: 36, marginBottom: 16, paddingHorizontal: 24,
  },

  datesRow: { paddingHorizontal: 24, gap: 8, paddingBottom: 4 },
  dateCard: {
    backgroundColor: CARD, borderRadius: 10,
    paddingVertical: 12, paddingHorizontal: 14,
    alignItems: 'center', borderWidth: 1, borderColor: BORDER,
    minWidth: 58, gap: 2,
  },
  dateCardActive: { borderColor: ACCENT },
  dateDay: { fontSize: 9, fontWeight: '500', color: SUB2, letterSpacing: 0.5 },
  dateNum: { fontSize: 20, fontWeight: '300', color: TXT, letterSpacing: -0.5 },
  dateMon: { fontSize: 9, color: SUB2 },
  dateTxtActive: { color: ACCENT },

  guestRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 24, gap: 24,
  },
  guestBtn: {
    width: 38, height: 38, borderRadius: 10,
    borderWidth: 1, borderColor: BORDER,
    justifyContent: 'center', alignItems: 'center',
  },
  guestBtnOff: { opacity: 0.2 },
  guestBtnTxt: { color: TXT, fontSize: 20, fontWeight: '200', lineHeight: 24 },
  guestNum:    { fontSize: 32, fontWeight: '200', color: TXT, letterSpacing: -1, minWidth: 48, textAlign: 'center' },

  msgBox: {
    marginHorizontal: 24, marginTop: 28,
    paddingVertical: 16, paddingHorizontal: 20,
    borderWidth: 1, borderColor: BORDER, borderRadius: 10,
  },
  msgTxt: { fontSize: 12, color: SUB, letterSpacing: 0.3 },

  summary: {
    marginHorizontal: 24, marginTop: 36,
    borderTopWidth: 1, borderTopColor: BORDER,
  },
  summaryRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: BORDER,
  },
  summaryLabel: { fontSize: 11, color: SUB2, letterSpacing: 0.5 },
  summaryValue: { fontSize: 13, fontWeight: '400', color: TXT },

  summaryEmpty: {
    marginHorizontal: 24, marginTop: 36,
    paddingVertical: 20, alignItems: 'center',
  },
  summaryEmptyTxt: { fontSize: 12, color: SUB2, letterSpacing: 0.3 },

  cta: {
    marginHorizontal: 24, marginTop: 40,
    backgroundColor: ACCENT, borderRadius: 10,
    paddingVertical: 16, alignItems: 'center',
  },
  ctaOff: { backgroundColor: '#111', borderWidth: 1, borderColor: BORDER },
  ctaTxt: { color: BG, fontSize: 13, fontWeight: '600', letterSpacing: 0.8, textTransform: 'lowercase' },
  ctaTxtOff: { color: SUB2 },
})

/* ─── Success Modal Styles ───────────────────────────────────────────── */
const sm = StyleSheet.create({
  backdrop: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.92)',
    justifyContent: 'flex-end',
  },
  card: {
    backgroundColor: '#080808',
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 36, paddingBottom: Platform.OS === 'ios' ? 52 : 36,
    borderTopWidth: 1, borderColor: BORDER,
    alignItems: 'center', gap: 12,
  },

  tick: {
    width: 44, height: 44, borderRadius: 22,
    borderWidth: 1, borderColor: '#2a4a2a',
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 8,
  },
  tickText: { fontSize: 18, color: '#4CAF50' },

  title: {
    fontSize: 22, fontWeight: '200', color: TXT,
    letterSpacing: 1, textAlign: 'center',
  },
  sub: {
    fontSize: 13, color: SUB, textAlign: 'center',
    lineHeight: 20, fontWeight: '300',
  },
  boldSub: { color: TXT, fontWeight: '400' },

  detailRow: {
    flexDirection: 'row', alignItems: 'center',
    marginTop: 8, marginBottom: 8,
    borderWidth: 1, borderColor: BORDER,
    borderRadius: 12, overflow: 'hidden', width: '100%',
  },
  detailItem: {
    flex: 1, paddingVertical: 16, alignItems: 'center', gap: 4,
  },
  detailDivider: { width: 1, height: 36, backgroundColor: BORDER },
  detailLabel: { fontSize: 9, color: SUB2, letterSpacing: 1.5, textTransform: 'uppercase' },
  detailVal:   { fontSize: 15, fontWeight: '300', color: TXT },

  btn: {
    marginTop: 8,
    borderWidth: 1, borderColor: BORDER,
    borderRadius: 10, paddingVertical: 11,
    paddingHorizontal: 36, alignItems: 'center',
    alignSelf: 'center',
  },
  btnText: { color: SUB, fontSize: 12, fontWeight: '500', letterSpacing: 1, textTransform: 'lowercase' },
})