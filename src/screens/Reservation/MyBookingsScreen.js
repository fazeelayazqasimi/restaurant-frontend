 import React, { useState, useEffect } from 'react'
import {
  View, Text, FlatList, StyleSheet,
  ActivityIndicator, RefreshControl, Platform
} from 'react-native'
import api from '../../services/api'

const STATUS = {
  pending:   { label: 'Pending',   bg: 'rgba(245,158,11,0.1)',  color: '#f59e0b', border: 'rgba(245,158,11,0.25)'  },
  confirmed: { label: 'Confirmed', bg: 'rgba(16,185,129,0.1)',  color: '#10b981', border: 'rgba(16,185,129,0.25)'  },
  rejected:  { label: 'Rejected',  bg: 'rgba(244,63,94,0.1)',   color: '#f43f5e', border: 'rgba(244,63,94,0.25)'   },
}

export default function MyBookingsScreen() {
  const [reservations, setReservations] = useState([])
  const [loading, setLoading]           = useState(true)
  const [refreshing, setRefreshing]     = useState(false)

  const fetchReservations = async () => {
    try {
      const res = await api.get('/reservations/user')
      setReservations(res.data.reservations)
    } catch (error) {
      console.error('Fetch reservations error:', error)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => { fetchReservations() }, [])

  const renderItem = ({ item }) => {
    const st = STATUS[item.status] || STATUS.pending
    return (
      <View style={s.card}>

        {/* Card top row */}
        <View style={s.cardTop}>
          <View style={s.cardRestaurantWrap}>
            <View style={s.cardLetter}>
              <Text style={s.cardLetterText}>{item.restaurant.name?.charAt(0) ?? 'R'}</Text>
            </View>
            <View style={s.cardRestaurantInfo}>
              <Text style={s.cardName} numberOfLines={1}>{item.restaurant.name}</Text>
              <Text style={s.cardLocation} numberOfLines={1}>◎  {item.restaurant.location}</Text>
            </View>
          </View>
          <View style={[s.statusBadge, { backgroundColor: st.bg, borderColor: st.border }]}>
            <View style={[s.statusDot, { backgroundColor: st.color }]} />
            <Text style={[s.statusText, { color: st.color }]}>{st.label}</Text>
          </View>
        </View>

        {/* Divider */}
        <View style={s.cardDivider} />

        {/* Details row */}
        <View style={s.detailsRow}>
          <DetailChip icon="◫" value={item.date} />
          <DetailChip icon="◷" value={item.time} />
          <DetailChip icon="◉" value={`${item.guests} guests`} />
        </View>

      </View>
    )
  }

  if (loading) {
    return (
      <View style={s.loadingScreen}>
        <ActivityIndicator size="large" color="#f43f5e" />
        <Text style={s.loadingText}>Loading bookings</Text>
      </View>
    )
  }

  return (
    <View style={s.root}>

      {/* Header */}
      <View style={s.header}>
        <Text style={s.headerEye}>Your Reservations</Text>
        <Text style={s.headerTitle}>My Bookings</Text>
        {reservations.length > 0 && (
          <View style={s.headerCount}>
            <Text style={s.headerCountText}>{reservations.length} total</Text>
          </View>
        )}
      </View>

      {reservations.length === 0 ? (
        <View style={s.emptyState}>
          <View style={s.emptyIcon}>
            <Text style={s.emptyIconText}>▤</Text>
          </View>
          <Text style={s.emptyTitle}>No bookings yet</Text>
          <Text style={s.emptySub}>Your reservations will appear here once you book a table.</Text>
        </View>
      ) : (
        <FlatList
          data={reservations}
          keyExtractor={item => item.id.toString()}
          renderItem={renderItem}
          contentContainerStyle={s.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); fetchReservations() }}
              tintColor="#f43f5e"
              colors={['#f43f5e']}
            />
          }
        />
      )}

    </View>
  )
}

function DetailChip({ icon, value }) {
  return (
    <View style={s.detailChip}>
      <Text style={s.detailChipIcon}>{icon}</Text>
      <Text style={s.detailChipText}>{value}</Text>
    </View>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f5f4f0' },

  // Loading
  loadingScreen: {
    flex: 1, backgroundColor: '#f5f4f0',
    justifyContent: 'center', alignItems: 'center', gap: 12,
  },
  loadingText: { fontSize: 13, color: '#94a3b8', marginTop: 4 },

  // Header
  header: {
    backgroundColor: '#f43f5e',
    paddingTop: Platform.OS === 'ios' ? 60 : 44,
    paddingBottom: 24,
    paddingHorizontal: 24,
  },
  headerEye: {
    fontSize: 11, fontWeight: '600', color: 'rgba(255,255,255,0.65)',
    letterSpacing: 0.3, textTransform: 'uppercase', marginBottom: 4,
  },
  headerTitle: { fontSize: 28, fontWeight: '800', color: '#fff', letterSpacing: -0.4 },
  headerCount: {
    alignSelf: 'flex-start', marginTop: 10,
    backgroundColor: 'rgba(0,0,0,0.15)',
    borderRadius: 99, paddingHorizontal: 12, paddingVertical: 5,
  },
  headerCountText: { fontSize: 12, color: 'rgba(255,255,255,0.85)', fontWeight: '600' },

  // List
  list: { padding: 16, paddingBottom: 40 },

  // Card
  card: {
    backgroundColor: '#fff', borderRadius: 18, marginBottom: 14,
    borderWidth: 1, borderColor: '#eef0f4',
    shadowColor: '#64748b', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07, shadowRadius: 8, elevation: 2,
    overflow: 'hidden',
  },
  cardTop: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16, gap: 10,
  },
  cardRestaurantWrap: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  cardLetter: {
    width: 44, height: 44, borderRadius: 13,
    backgroundColor: '#fef2f4',
    borderWidth: 1, borderColor: 'rgba(244,63,94,0.12)',
    justifyContent: 'center', alignItems: 'center',
  },
  cardLetterText: { fontSize: 20, fontWeight: '800', color: 'rgba(244,63,94,0.3)' },
  cardRestaurantInfo: { flex: 1, gap: 3 },
  cardName:     { fontSize: 15, fontWeight: '700', color: '#0f172a', letterSpacing: -0.1 },
  cardLocation: { fontSize: 12, color: '#94a3b8' },

  // Status badge
  statusBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 99, borderWidth: 1,
  },
  statusDot:  { width: 5, height: 5, borderRadius: 3 },
  statusText: { fontSize: 11, fontWeight: '700', letterSpacing: 0.1 },

  // Divider
  cardDivider: { height: 1, backgroundColor: '#f5f6f8', marginHorizontal: 16 },

  // Details
  detailsRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 14, gap: 8,
  },
  detailChip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: '#f8f9fb', borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 6,
    borderWidth: 1, borderColor: '#eef0f4',
  },
  detailChipIcon: { fontSize: 12, color: '#f43f5e', lineHeight: 16 },
  detailChipText: { fontSize: 12, fontWeight: '600', color: '#64748b' },

  // Empty
  emptyState: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
    paddingBottom: 60, paddingHorizontal: 40, gap: 12,
  },
  emptyIcon: {
    width: 64, height: 64, borderRadius: 20,
    backgroundColor: '#fef2f4', borderWidth: 1,
    borderColor: 'rgba(244,63,94,0.1)',
    justifyContent: 'center', alignItems: 'center', marginBottom: 4,
  },
  emptyIconText: { fontSize: 28, color: '#fecdd3' },
  emptyTitle:    { fontSize: 18, fontWeight: '800', color: '#0f172a' },
  emptySub:      { fontSize: 14, color: '#94a3b8', textAlign: 'center', lineHeight: 20 },
})