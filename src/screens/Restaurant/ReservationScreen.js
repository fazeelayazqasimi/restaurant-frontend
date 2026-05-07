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
      const value      = d.toISOString().split('T')[0]
      const label      = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
      const displayDay = i === 1 ? 'Tomorrow' : d.toLocaleDateString('en-US', { weekday: 'short' })
      days.push({ value, label, displayDay })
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
      await api.post('/reservations', { restaurantId: restaurant.id, date, time, guests })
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
          <Text style={s.headerLocation}>{restaurant.location}</Text>
        </View>
      </View>

      <View style={s.body}>

        {/* Date */}
        <View style={s.section}>
          <Text style={s.sectionLabel}>Date</Text>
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
                  <Text style={[s.dateDay, date === day.value && s.dateLabelActive]}>{day.displayDay}</Text>
                  <Text style={[s.dateNum, date === day.value && s.dateLabelActive]}>{parts[2]}</Text>
                  <Text style={[s.dateMon, date === day.value && s.dateLabelActive]}>{parts[1]}</Text>
                </TouchableOpacity>
              )
            })}
          </ScrollView>
        </View>

        {/* Time */}
        <View style={s.section}>
          <Text style={s.sectionLabel}>Time</Text>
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
          <Text style={s.sectionLabel}>Guests</Text>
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
            <SummaryRow label="Restaurant" value={restaurant.name} />
            <SummaryRow label="Date"       value={date} />
            <SummaryRow label="Time"       value={time} />
            <SummaryRow label="Guests"     value={`${guests} ${guests === 1 ? 'person' : 'people'}`} />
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

function SummaryRow({ label, value }) {
  return (
    <View style={s.summaryRow}>
      <Text style={s.summaryLabel}>{label}</Text>
      <Text style={s.summaryValue}>{value}</Text>
    </View>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#1a1a1a' },

  header: {
    backgroundColor: '#242424',
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: Platform.OS === 'ios' ? 56 : 40,
    paddingBottom: 20, gap: 14,
    borderBottomWidth: 1, borderBottomColor: '#2e2e2e',
  },
  headerLetter: {
    width: 52, height: 52, borderRadius: 14,
    backgroundColor: '#2e2e2e', borderWidth: 1, borderColor: '#383838',
    justifyContent: 'center', alignItems: 'center',
  },
  headerLetterText: { fontSize: 24, fontWeight: '800', color: '#f04e37' },
  headerInfo:       { flex: 1 },
  headerName:       { fontSize: 17, fontWeight: '800', color: '#ffffff', letterSpacing: -0.2, marginBottom: 4 },
  headerLocation:   { fontSize: 13, color: '#666666' },

  body:         { padding: 20 },
  section:      { marginTop: 28 },
  sectionLabel: { fontSize: 11, fontWeight: '700', color: '#f04e37', letterSpacing: 1.4, textTransform: 'uppercase', marginBottom: 14 },

  datesRow: { gap: 10, paddingBottom: 4 },
  dateCard: {
    backgroundColor: '#242424', borderRadius: 12,
    paddingVertical: 12, paddingHorizontal: 14,
    alignItems: 'center', borderWidth: 1, borderColor: '#2e2e2e',
    minWidth: 64, gap: 2,
  },
  dateCardActive:  { backgroundColor: '#f04e37', borderColor: '#f04e37' },
  dateDay:         { fontSize: 11, fontWeight: '600', color: '#666666' },
  dateNum:         { fontSize: 20, fontWeight: '800', color: '#ffffff', letterSpacing: -0.3 },
  dateMon:         { fontSize: 11, color: '#666666' },
  dateLabelActive: { color: '#ffffff' },

  timeGrid:           { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  timeChip:           { backgroundColor: '#242424', borderRadius: 10, paddingVertical: 10, paddingHorizontal: 18, borderWidth: 1, borderColor: '#2e2e2e' },
  timeChipActive:     { backgroundColor: '#f04e37', borderColor: '#f04e37' },
  timeChipText:       { fontSize: 14, fontWeight: '600', color: '#888888' },
  timeChipTextActive: { color: '#ffffff' },

  guestRow:       { flexDirection: 'row', alignItems: 'center', gap: 28 },
  guestBtn:       { width: 46, height: 46, borderRadius: 13, backgroundColor: '#f04e37', justifyContent: 'center', alignItems: 'center' },
  guestBtnDim:    { backgroundColor: '#2e2e2e' },
  guestBtnText:   { color: '#ffffff', fontSize: 22, fontWeight: '700', lineHeight: 26 },
  guestCountWrap: { alignItems: 'center', gap: 2 },
  guestCount:     { fontSize: 32, fontWeight: '800', color: '#ffffff', letterSpacing: -0.5 },
  guestCountSub:  { fontSize: 12, color: '#666666' },

  summary: {
    backgroundColor: '#242424', borderRadius: 16, padding: 20,
    marginTop: 28, borderWidth: 1, borderColor: '#2e2e2e',
  },
  summaryTitle:   { fontSize: 11, fontWeight: '700', color: '#f04e37', textTransform: 'uppercase', letterSpacing: 1.2 },
  summaryDivider: { height: 1, backgroundColor: '#2e2e2e', marginVertical: 14 },
  summaryRow:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  summaryLabel:   { fontSize: 13, color: '#666666' },
  summaryValue:   { fontSize: 13, fontWeight: '600', color: '#ffffff', flex: 1, textAlign: 'right' },

  summaryPlaceholder:     { backgroundColor: '#242424', borderRadius: 16, padding: 20, marginTop: 28, borderWidth: 1, borderColor: '#2e2e2e', alignItems: 'center' },
  summaryPlaceholderText: { fontSize: 13, color: '#555555', textAlign: 'center', lineHeight: 20 },

  confirmBtn:     { backgroundColor: '#f04e37', borderRadius: 12, paddingVertical: 17, alignItems: 'center', marginTop: 24, marginBottom: 48 },
  confirmBtnDim:  { backgroundColor: '#2e2e2e' },
  confirmBtnText: { color: '#ffffff', fontSize: 16, fontWeight: '700', letterSpacing: 0.1 },
})