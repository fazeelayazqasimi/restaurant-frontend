import React, { useState } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity,
  Alert, ActivityIndicator, ScrollView, Platform
} from 'react-native'
import api from '../../services/api'

export default function ReservationScreen({ route, navigation }) {
  const { restaurant } = route.params

  const [date, setDate]     = useState('')
  const [time, setTime]     = useState('')
  const [guests, setGuests] = useState(2)
  const [loading, setLoading] = useState(false)

  const getNext7Days = () => {
    const days = []
    for (let i = 1; i <= 7; i++) {
      const d = new Date()
      d.setDate(d.getDate() + i)
      const formatted = d.toISOString().split('T')[0]
      const label = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
      days.push({ value: formatted, label })
    }
    return days
  }

  const timeSlots = [
    '12:00', '13:00', '14:00', '15:00',
    '16:00', '17:00', '18:00', '19:00',
    '20:00', '21:00', '22:00',
  ]

  const handleBooking = async () => {
    if (!date) return Alert.alert('Select Date', 'Please choose a date.')
    if (!time) return Alert.alert('Select Time', 'Please choose a time slot.')
    try {
      setLoading(true)
      await api.post('/reservations', {
        restaurantId: restaurant.id,
        date, time, guests,
      })
      Alert.alert(
        'Reservation Confirmed',
        `Your table at ${restaurant.name} is booked for ${date} at ${time}.`,
        [{ text: 'View Bookings', onPress: () => navigation.navigate('MyBookings') }]
      )
    } catch (error) {
      Alert.alert('Booking Failed', error.response?.data?.message || 'Booking failed.')
    } finally {
      setLoading(false)
    }
  }

  const days = getNext7Days()

  return (
    <ScrollView style={s.root} showsVerticalScrollIndicator={false}>

      {/* Restaurant header */}
      <View style={s.header}>
        <View style={s.headerLetter}>
          <Text style={s.headerLetterText}>{restaurant.name?.charAt(0) ?? 'R'}</Text>
        </View>
        <View style={s.headerInfo}>
          <Text style={s.headerName}>{restaurant.name}</Text>
          <Text style={s.headerLocation}>◎  {restaurant.location}</Text>
        </View>
      </View>

      <View style={s.body}>

        {/* Date */}
        <View style={s.section}>
          <SectionLabel text="Select Date" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.datesRow}>
            {days.map(day => {
              const parts = day.label.split(' ')
              return (
                <TouchableOpacity
                  key={day.value}
                  style={[s.dateCard, date === day.value && s.dateCardActive]}
                  onPress={() => setDate(day.value)}
                  activeOpacity={0.8}
                >
                  <Text style={[s.dateDay, date === day.value && s.dateLabelActive]}>{parts[0]}</Text>
                  <Text style={[s.dateNum, date === day.value && s.dateLabelActive]}>{parts[2]}</Text>
                  <Text style={[s.dateMon, date === day.value && s.dateLabelActive]}>{parts[1]}</Text>
                </TouchableOpacity>
              )
            })}
          </ScrollView>
        </View>

        {/* Time */}
        <View style={s.section}>
          <SectionLabel text="Select Time" />
          <View style={s.timeGrid}>
            {timeSlots.map(slot => (
              <TouchableOpacity
                key={slot}
                style={[s.timeChip, time === slot && s.timeChipActive]}
                onPress={() => setTime(slot)}
                activeOpacity={0.8}
              >
                <Text style={[s.timeChipText, time === slot && s.timeChipTextActive]}>{slot}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Guests */}
        <View style={s.section}>
          <SectionLabel text="Number of Guests" />
          <View style={s.guestRow}>
            <TouchableOpacity
              style={[s.guestBtn, guests <= 1 && s.guestBtnDim]}
              onPress={() => setGuests(g => Math.max(1, g - 1))}
              activeOpacity={0.8}
            >
              <Text style={s.guestBtnText}>−</Text>
            </TouchableOpacity>
            <View style={s.guestCountWrap}>
              <Text style={s.guestCount}>{guests}</Text>
              <Text style={s.guestCountSub}>{guests === 1 ? 'guest' : 'guests'}</Text>
            </View>
            <TouchableOpacity
              style={[s.guestBtn, guests >= 20 && s.guestBtnDim]}
              onPress={() => setGuests(g => Math.min(20, g + 1))}
              activeOpacity={0.8}
            >
              <Text style={s.guestBtnText}>+</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Summary */}
        {date && time ? (
          <View style={s.summary}>
            <Text style={s.summaryTitle}>Booking Summary</Text>
            <View style={s.summaryDivider} />
            <SummaryRow icon="▤" label="Restaurant" value={restaurant.name} />
            <SummaryRow icon="◫" label="Date"       value={date} />
            <SummaryRow icon="◷" label="Time"       value={time} />
            <SummaryRow icon="◉" label="Guests"     value={`${guests} ${guests === 1 ? 'person' : 'people'}`} />
          </View>
        ) : (
          <View style={s.summaryPlaceholder}>
            <Text style={s.summaryPlaceholderText}>Select a date and time to see your booking summary.</Text>
          </View>
        )}

        {/* Confirm */}
        <TouchableOpacity
          style={[s.confirmBtn, (!date || !time || loading) && s.confirmBtnDim]}
          onPress={handleBooking}
          activeOpacity={0.87}
          disabled={loading || !date || !time}
        >
          {loading
            ? <ActivityIndicator color="#fff" size="small" />
            : <Text style={s.confirmBtnText}>Confirm Reservation</Text>
          }
        </TouchableOpacity>

      </View>
    </ScrollView>
  )
}

function SectionLabel({ text }) {
  return (
    <View style={s.labelRow}>
      <View style={s.labelDash} />
      <Text style={s.labelText}>{text}</Text>
    </View>
  )
}

function SummaryRow({ icon, label, value }) {
  return (
    <View style={s.summaryRow}>
      <Text style={s.summaryIcon}>{icon}</Text>
      <Text style={s.summaryLabel}>{label}</Text>
      <Text style={s.summaryValue}>{value}</Text>
    </View>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f5f4f0' },

  header: {
    backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 16, gap: 14,
    borderBottomWidth: 1, borderBottomColor: '#eef0f4',
  },
  headerLetter: {
    width: 52, height: 52, borderRadius: 15,
    backgroundColor: '#fef2f4',
    borderWidth: 1, borderColor: 'rgba(244,63,94,0.12)',
    justifyContent: 'center', alignItems: 'center',
  },
  headerLetterText: { fontSize: 24, fontWeight: '800', color: 'rgba(244,63,94,0.28)' },
  headerInfo:    { flex: 1 },
  headerName:    { fontSize: 17, fontWeight: '800', color: '#0f172a', letterSpacing: -0.2, marginBottom: 4 },
  headerLocation:{ fontSize: 13, color: '#94a3b8' },

  body: { padding: 20 },

  section:   { marginTop: 24 },
  labelRow:  { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14 },
  labelDash: { width: 20, height: 2.5, backgroundColor: '#f43f5e', borderRadius: 2 },
  labelText: { fontSize: 11, fontWeight: '700', color: '#0f172a', letterSpacing: 0.1, textTransform: 'uppercase' },

  datesRow: { gap: 10, paddingBottom: 4 },
  dateCard: {
    backgroundColor: '#fff', borderRadius: 14,
    paddingVertical: 12, paddingHorizontal: 14,
    alignItems: 'center', borderWidth: 1.5, borderColor: '#eef0f4',
    minWidth: 64, gap: 2,
  },
  dateCardActive: { backgroundColor: '#f43f5e', borderColor: '#f43f5e' },
  dateDay:        { fontSize: 11, fontWeight: '600', color: '#94a3b8' },
  dateNum:        { fontSize: 20, fontWeight: '800', color: '#0f172a', letterSpacing: -0.3 },
  dateMon:        { fontSize: 11, color: '#94a3b8' },
  dateLabelActive:{ color: '#fff' },

  timeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  timeChip: {
    backgroundColor: '#fff', borderRadius: 10,
    paddingVertical: 10, paddingHorizontal: 18,
    borderWidth: 1.5, borderColor: '#eef0f4',
  },
  timeChipActive:     { backgroundColor: '#f43f5e', borderColor: '#f43f5e' },
  timeChipText:       { fontSize: 14, fontWeight: '600', color: '#64748b' },
  timeChipTextActive: { color: '#fff' },

  guestRow:     { flexDirection: 'row', alignItems: 'center', gap: 24 },
  guestBtn: {
    width: 46, height: 46, borderRadius: 14, backgroundColor: '#f43f5e',
    justifyContent: 'center', alignItems: 'center',
    shadowColor: '#f43f5e', shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25, shadowRadius: 8, elevation: 4,
  },
  guestBtnDim:  { backgroundColor: '#fecdd3', shadowOpacity: 0 },
  guestBtnText: { color: '#fff', fontSize: 22, fontWeight: '700', lineHeight: 26 },
  guestCountWrap: { alignItems: 'center', gap: 2 },
  guestCount:     { fontSize: 32, fontWeight: '800', color: '#0f172a', letterSpacing: -0.5 },
  guestCountSub:  { fontSize: 12, color: '#94a3b8' },

  summary: {
    backgroundColor: '#fff', borderRadius: 18, padding: 20,
    marginTop: 28, borderWidth: 1, borderColor: '#eef0f4',
    shadowColor: '#64748b', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  summaryTitle:   { fontSize: 13, fontWeight: '700', color: '#0f172a', textTransform: 'uppercase', letterSpacing: 0.1 },
  summaryDivider: { height: 1, backgroundColor: '#f0f2f5', marginVertical: 14 },
  summaryRow:     { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  summaryIcon:    { fontSize: 14, color: '#f43f5e', width: 18, textAlign: 'center', lineHeight: 20 },
  summaryLabel:   { fontSize: 13, color: '#94a3b8', width: 80 },
  summaryValue:   { fontSize: 13, fontWeight: '600', color: '#0f172a', flex: 1 },

  summaryPlaceholder: {
    backgroundColor: '#fff', borderRadius: 18, padding: 20,
    marginTop: 28, borderWidth: 1, borderColor: '#eef0f4', alignItems: 'center',
  },
  summaryPlaceholderText: { fontSize: 13, color: '#b0bec5', textAlign: 'center', lineHeight: 20 },

  confirmBtn: {
    backgroundColor: '#f43f5e', borderRadius: 14,
    paddingVertical: 16, alignItems: 'center',
    marginTop: 24, marginBottom: 44,
    shadowColor: '#f43f5e', shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.28, shadowRadius: 12, elevation: 6,
  },
  confirmBtnDim:  { backgroundColor: '#fecdd3', shadowOpacity: 0 },
  confirmBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
})