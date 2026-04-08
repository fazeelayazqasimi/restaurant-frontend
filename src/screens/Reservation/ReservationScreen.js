import React, { useState, useEffect } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity,
  Alert, ActivityIndicator, ScrollView, Platform
} from 'react-native'
import api from '../../services/api'

export default function ReservationScreen({ route, navigation }) {
  const { restaurant } = route.params

  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [guests, setGuests] = useState(2)
  const [loading, setLoading] = useState(false)
  const [tables, setTables] = useState([])
  const [selectedTable, setSelectedTable] = useState(null)
  const [tablesLoading, setTablesLoading] = useState(false)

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
      const value = d.toISOString().split('T')[0]
      const label = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
      const displayDay = i === 0 ? 'Today' : d.toLocaleDateString('en-US', { weekday: 'short' })
      days.push({ value, label, displayDay })
    }
    return days
  }

  useEffect(() => {
    const today = new Date().toISOString().split('T')[0]
    setDate(today)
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
    } catch (err) {
      console.error('Fetch tables error:', err)
      setTables([])
    } finally {
      setTablesLoading(false)
    }
  }

  // ✅ FIXED: Booking request with proper alert and redirect
  const handleBookingRequest = async () => {
    if (!date) {
      Alert.alert('Select Date', 'Please choose a date.')
      return
    }
    if (!time) {
      Alert.alert('Select Time', 'Please choose a time slot.')
      return
    }
    if (!selectedTable) {
      Alert.alert('Select Table', 'Please choose a table.')
      return
    }

    try {
      setLoading(true)
      
      // Send booking request with status 'pending'
      const response = await api.post('/reservations', {
        restaurantId: restaurant.id,
        date, 
        time, 
        guests,
        tableId: selectedTable.id,
        status: 'pending'
      })

      console.log('Booking successful:', response.data)

      // ✅ Show alert first
      Alert.alert(
        '📨 Reservation Request Sent!',
        `Your booking request for ${restaurant.name} on ${date} at ${time} has been shared with the restaurant.\n\nThey will approve or decline your request. You can check the status in "My Bookings".`,
        [
          {
            text: 'View My Bookings',
            onPress: () => {
              // ✅ Go back to Main tab and then to MyBookings
              navigation.popToTop?.()
              navigation.navigate('Main', { screen: 'MyBookings' })
            }
          },
          {
            text: 'Back to Home',
            onPress: () => {
              navigation.popToTop?.()
              navigation.navigate('Main', { screen: 'Home' })
            },
            style: 'cancel'
          }
        ]
      )
      
    } catch (error) {
      console.error('Booking error:', error.response?.data || error.message)
      Alert.alert(
        'Request Failed', 
        error.response?.data?.message || 'Something went wrong. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  const days = getNext7Days()

  return (
    <ScrollView style={s.root} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={s.header}>
        <View style={s.headerImageWrap}>
          <Text style={s.headerImageLetter}>{restaurant.name?.charAt(0) ?? 'R'}</Text>
        </View>
        <View style={s.headerInfo}>
          <Text style={s.headerName}>{restaurant.name}</Text>
          <Text style={s.headerLocation}>◎ {restaurant.location}</Text>
          <Text style={s.headerHours}>◷ {restaurant.openingTime} — {restaurant.closingTime}</Text>
        </View>
      </View>

      <View style={s.body}>

        {/* Date */}
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <View style={s.sectionDash} />
            <Text style={s.sectionLabel}>Select Date</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.datesRow}>
            {days.map(day => (
              <TouchableOpacity
                key={day.value}
                style={[s.dateCard, date === day.value && s.dateCardActive]}
                onPress={() => setDate(day.value)}
                activeOpacity={0.8}
              >
                <Text style={[s.dateDay, date === day.value && s.dateDayActive]}>
                  {day.displayDay}
                </Text>
                <Text style={[s.dateNum, date === day.value && s.dateNumActive]}>
                  {day.label.split(' ')[2]}
                </Text>
                <Text style={[s.dateMon, date === day.value && s.dateMonActive]}>
                  {day.label.split(' ')[1]}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Time */}
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <View style={s.sectionDash} />
            <Text style={s.sectionLabel}>Select Time</Text>
          </View>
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
          <View style={s.sectionHeader}>
            <View style={s.sectionDash} />
            <Text style={s.sectionLabel}>Number of Guests</Text>
          </View>
          <View style={s.guestRow}>
            <TouchableOpacity
              style={[s.guestBtn, guests <= 1 && s.guestBtnDisabled]}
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
              style={[s.guestBtn, guests >= 20 && s.guestBtnDisabled]}
              onPress={() => setGuests(g => Math.min(20, g + 1))}
              activeOpacity={0.8}
            >
              <Text style={s.guestBtnText}>+</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Tables */}
        {date && time && (
          <View style={s.section}>
            <View style={s.sectionHeader}>
              <View style={s.sectionDash} />
              <Text style={s.sectionLabel}>Select Table</Text>
            </View>

            {tablesLoading ? (
              <ActivityIndicator color="#f43f5e" style={{ marginTop: 10 }} />
            ) : tables.length === 0 ? (
              <View style={s.noTables}>
                <Text style={s.noTablesEmoji}>😔</Text>
                <Text style={s.noTablesText}>No tables available</Text>
                <Text style={s.noTablesSubText}>Try a different date or time</Text>
              </View>
            ) : (
              <>
                <View style={s.tablesSummaryBar}>
                  <Text style={s.tablesSummaryText}>{tables.length} tables available for {time}</Text>
                </View>
                <View style={s.tableGrid}>
                  {tables.map(table => {
                    const notEnoughSeats = table.capacity < guests
                    return (
                      <TouchableOpacity
                        key={table.id}
                        style={[
                          s.tableCard,
                          selectedTable?.id === table.id && s.tableCardActive,
                          notEnoughSeats && s.tableCardDisabled
                        ]}
                        onPress={() => {
                          if (notEnoughSeats) {
                            Alert.alert('Not Enough Seats', `This table has ${table.capacity} seat(s) but you selected ${guests} guest(s).`)
                            return
                          }
                          setSelectedTable(table)
                        }}
                        activeOpacity={0.8}
                      >
                        <Text style={s.tableCardIcon}>🪑</Text>
                        <Text style={[s.tableCardNumber, selectedTable?.id === table.id && s.tableCardTextActive, notEnoughSeats && s.tableCardDisabledText]}>
                          T-{table.tableNumber}
                        </Text>
                        <View style={[s.tableCardBadge, selectedTable?.id === table.id && s.tableCardBadgeActive, notEnoughSeats && s.tableCardBadgeDisabled]}>
                          <Text style={[s.tableCardBadgeText, selectedTable?.id === table.id && s.tableCardBadgeTextActive, notEnoughSeats && s.tableCardDisabledText]}>
                            {table.capacity} seats
                          </Text>
                        </View>
                        {notEnoughSeats && <Text style={s.tableCardTooSmall}>Too small</Text>}
                      </TouchableOpacity>
                    )
                  })}
                </View>
              </>
            )}
          </View>
        )}

        {/* Summary */}
        {date && time && selectedTable ? (
          <View style={s.summary}>
            <Text style={s.summaryTitle}>Booking Summary</Text>
            <View style={s.summaryDivider} />
            <SummaryRow icon="▤" label="Restaurant" value={restaurant.name} />
            <SummaryRow icon="◫" label="Date"       value={date} />
            <SummaryRow icon="◷" label="Time"       value={time} />
            <SummaryRow icon="◎" label="Guests"     value={`${guests} ${guests === 1 ? 'person' : 'people'}`} />
            <SummaryRow icon="▦" label="Table"      value={`T-${selectedTable.tableNumber} (${selectedTable.capacity} seats)`} />
          </View>
        ) : (
          <View style={s.summaryPlaceholder}>
            <Text style={s.summaryPlaceholderText}>
              Select date, time and table to see your booking summary.
            </Text>
          </View>
        )}

        <TouchableOpacity
          style={[s.confirmBtn, (!date || !time || !selectedTable || loading) && s.confirmBtnDisabled]}
          onPress={handleBookingRequest}
          activeOpacity={0.87}
          disabled={loading || !date || !time || !selectedTable}
        >
          {loading
            ? <ActivityIndicator color="#fff" size="small" />
            : <Text style={s.confirmBtnText}>Send Reservation Request</Text>
          }
        </TouchableOpacity>

      </View>
    </ScrollView>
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
  header: { backgroundColor: '#fff', paddingTop: 16, paddingBottom: 20, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 16, borderBottomWidth: 1, borderBottomColor: '#eef0f4' },
  headerImageWrap: { width: 56, height: 56, borderRadius: 16, backgroundColor: '#fef2f4', borderWidth: 1, borderColor: 'rgba(244,63,94,0.12)', justifyContent: 'center', alignItems: 'center' },
  headerImageLetter: { fontSize: 26, fontWeight: '800', color: 'rgba(244,63,94,0.3)' },
  headerInfo: { flex: 1, gap: 4 },
  headerName: { fontSize: 17, fontWeight: '800', color: '#0f172a', letterSpacing: -0.2 },
  headerLocation: { fontSize: 13, color: '#94a3b8' },
  headerHours: { fontSize: 12, color: '#b0bec5' },
  body: { padding: 20, gap: 4 },
  section: { marginTop: 24 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14 },
  sectionDash: { width: 20, height: 2.5, backgroundColor: '#f43f5e', borderRadius: 2 },
  sectionLabel: { fontSize: 13, fontWeight: '700', color: '#0f172a', letterSpacing: 0.1, textTransform: 'uppercase' },
  datesRow: { gap: 10, paddingBottom: 4 },
  dateCard: { backgroundColor: '#fff', borderRadius: 14, paddingVertical: 12, paddingHorizontal: 16, alignItems: 'center', borderWidth: 1.5, borderColor: '#eef0f4', minWidth: 68, gap: 2 },
  dateCardActive: { backgroundColor: '#f43f5e', borderColor: '#f43f5e' },
  dateDay: { fontSize: 11, fontWeight: '600', color: '#94a3b8', letterSpacing: 0.1 },
  dateDayActive: { color: 'rgba(255,255,255,0.8)' },
  dateNum: { fontSize: 20, fontWeight: '800', color: '#0f172a', letterSpacing: -0.3 },
  dateNumActive: { color: '#fff' },
  dateMon: { fontSize: 11, color: '#94a3b8' },
  dateMonActive: { color: 'rgba(255,255,255,0.8)' },
  timeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  timeChip: { backgroundColor: '#fff', borderRadius: 10, paddingVertical: 10, paddingHorizontal: 18, borderWidth: 1.5, borderColor: '#eef0f4' },
  timeChipActive: { backgroundColor: '#f43f5e', borderColor: '#f43f5e' },
  timeChipText: { fontSize: 14, fontWeight: '600', color: '#64748b' },
  timeChipTextActive: { color: '#fff' },
  guestRow: { flexDirection: 'row', alignItems: 'center', gap: 24 },
  guestBtn: { width: 46, height: 46, borderRadius: 14, backgroundColor: '#f43f5e', justifyContent: 'center', alignItems: 'center', shadowColor: '#f43f5e', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.25, shadowRadius: 8, elevation: 4 },
  guestBtnDisabled: { backgroundColor: '#fecdd3', shadowOpacity: 0 },
  guestBtnText: { color: '#fff', fontSize: 22, fontWeight: '700', lineHeight: 26 },
  guestCountWrap: { alignItems: 'center', gap: 2 },
  guestCount: { fontSize: 32, fontWeight: '800', color: '#0f172a', letterSpacing: -0.5 },
  guestCountSub: { fontSize: 12, color: '#94a3b8' },
  tablesSummaryBar: { backgroundColor: '#f0fdf4', borderRadius: 10, padding: 10, marginBottom: 14, borderWidth: 1, borderColor: '#bbf7d0' },
  tablesSummaryText: { fontSize: 13, fontWeight: '600', color: '#16a34a' },
  tableGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tableCard: { backgroundColor: '#fff', borderRadius: 14, padding: 14, alignItems: 'center', borderWidth: 1.5, borderColor: '#eef0f4', width: '30%', shadowColor: '#64748b', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 1 },
  tableCardActive: { backgroundColor: '#f43f5e', borderColor: '#f43f5e' },
  tableCardDisabled: { backgroundColor: '#f8fafc', borderColor: '#e2e8f0', opacity: 0.6 },
  tableCardIcon: { fontSize: 22, marginBottom: 6 },
  tableCardNumber: { fontSize: 13, fontWeight: '800', color: '#0f172a', marginBottom: 6 },
  tableCardTextActive: { color: '#fff' },
  tableCardDisabledText: { color: '#94a3b8' },
  tableCardBadge: { backgroundColor: '#f1f5f9', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  tableCardBadgeActive: { backgroundColor: 'rgba(255,255,255,0.25)' },
  tableCardBadgeDisabled: { backgroundColor: '#f1f5f9' },
  tableCardBadgeText: { fontSize: 11, fontWeight: '600', color: '#64748b' },
  tableCardBadgeTextActive: { color: '#fff' },
  tableCardTooSmall: { fontSize: 10, fontWeight: '700', color: '#f43f5e', marginTop: 4, textTransform: 'uppercase', letterSpacing: 0.2 },
  noTables: { backgroundColor: '#fff', borderRadius: 14, padding: 24, alignItems: 'center', borderWidth: 1, borderColor: '#eef0f4' },
  noTablesEmoji: { fontSize: 36, marginBottom: 10 },
  noTablesText: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  noTablesSubText: { fontSize: 13, color: '#94a3b8', marginTop: 4 },
  summary: { backgroundColor: '#fff', borderRadius: 18, padding: 20, marginTop: 28, borderWidth: 1, borderColor: '#eef0f4', shadowColor: '#64748b', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  summaryTitle: { fontSize: 13, fontWeight: '700', color: '#0f172a', textTransform: 'uppercase', letterSpacing: 0.1 },
  summaryDivider: { height: 1, backgroundColor: '#f0f2f5', marginVertical: 14 },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  summaryIcon: { fontSize: 14, color: '#f43f5e', width: 18, textAlign: 'center' },
  summaryLabel: { fontSize: 13, color: '#94a3b8', width: 80 },
  summaryValue: { fontSize: 13, fontWeight: '600', color: '#0f172a', flex: 1 },
  summaryPlaceholder: { backgroundColor: '#fff', borderRadius: 18, padding: 20, marginTop: 28, borderWidth: 1, borderColor: '#eef0f4', alignItems: 'center' },
  summaryPlaceholderText: { fontSize: 13, color: '#b0bec5', textAlign: 'center', lineHeight: 20 },
  confirmBtn: { backgroundColor: '#f43f5e', borderRadius: 14, paddingVertical: 16, alignItems: 'center', marginTop: 24, marginBottom: 44, shadowColor: '#f43f5e', shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.28, shadowRadius: 12, elevation: 6 },
  confirmBtnDisabled: { backgroundColor: '#fecdd3', shadowOpacity: 0 },
  confirmBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
})