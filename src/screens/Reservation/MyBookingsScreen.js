import React, { useState, useEffect } from 'react'
import {
  View, Text, FlatList, StyleSheet,
  ActivityIndicator, RefreshControl, Platform
} from 'react-native'
import api from '../../services/api'

const STATUS = {
  pending:   { label: 'Pending',   bg: 'rgba(240,78,55,0.12)',  color: '#f04e37', border: 'rgba(240,78,55,0.25)' },
  confirmed: { label: 'Confirmed', bg: 'rgba(255,255,255,0.07)', color: '#ffffff', border: 'rgba(255,255,255,0.15)' },
  cancelled: { label: 'Cancelled', bg: 'rgba(136,136,136,0.12)', color: '#888888', border: 'rgba(136,136,136,0.2)' },
  completed: { label: 'Completed', bg: 'rgba(255,255,255,0.07)', color: '#aaaaaa', border: 'rgba(255,255,255,0.1)' },
  no_show:   { label: 'No Show',   bg: 'rgba(136,136,136,0.1)', color: '#666666', border: 'rgba(136,136,136,0.15)' },
  rejected:  { label: 'Rejected',  bg: 'rgba(136,136,136,0.12)', color: '#888888', border: 'rgba(136,136,136,0.2)' },
}

// Format date from yyyy-MM-dd to dd-MM-yyyy
function formatDate(dateStr) {
  if (!dateStr) return dateStr
  const parts = dateStr.split('-')
  if (parts.length !== 3) return dateStr
  const [yyyy, mm, dd] = parts
  return `${dd}-${mm}-${yyyy}`
}

export default function MyBookingsScreen() {
  const [reservations, setReservations] = useState([])
  const [loading, setLoading]           = useState(true)
  const [refreshing, setRefreshing]     = useState(false)

  const fetchReservations = async () => {
    try {
      const res = await api.get('/reservations/user')
      setReservations(res.data.reservations || [])
    } catch (err) {
      console.error('Fetch reservations error:', err)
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
        <View style={s.cardTop}>
          <View style={s.cardLetter}>
            <Text style={s.cardLetterText}>
              {item.restaurant?.name?.charAt(0) ?? 'R'}
            </Text>
          </View>
          <View style={s.cardInfo}>
            <Text style={s.cardName} numberOfLines={1}>
              {item.restaurant?.name || 'Restaurant'}
            </Text>
            <Text style={s.cardLocation} numberOfLines={1}>
              {item.restaurant?.location || '—'}
            </Text>
          </View>
          <View style={[s.statusBadge, { backgroundColor: st.bg, borderColor: st.border }]}>
            <View style={[s.statusDot, { backgroundColor: st.color }]} />
            <Text style={[s.statusText, { color: st.color }]}>{st.label}</Text>
          </View>
        </View>

        <View style={s.cardDivider} />

        <View style={s.detailsRow}>
          <Chip label={formatDate(item.date)} />
          <Chip label={item.time} />
          <Chip label={`${item.guests} guests`} />
        </View>
      </View>
    )
  }

  if (loading) {
    return (
      <View style={s.loadingScreen}>
        <ActivityIndicator size="large" color="#f04e37" />
        <Text style={s.loadingText}>Loading bookings</Text>
      </View>
    )
  }

  return (
    <View style={s.root}>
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
        <View style={s.empty}>
          <View style={s.emptyIcon}>
            <Text style={s.emptyIconText}>—</Text>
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
              tintColor="#f04e37"
              colors={['#f04e37']}
            />
          }
        />
      )}
    </View>
  )
}

function Chip({ label }) {
  return (
    <View style={s.chip}>
      <Text style={s.chipText}>{label}</Text>
    </View>
  )
}

const s = StyleSheet.create({
  root:        { flex: 1, backgroundColor: '#1a1a1a' },
  loadingScreen: {
    flex: 1, backgroundColor: '#1a1a1a',
    justifyContent: 'center', alignItems: 'center', gap: 12,
  },
  loadingText: { fontSize: 13, color: '#666666' },

  // ── Header ──────────────────────────────────────────
  header: {
    backgroundColor: '#1a1a1a',
    paddingTop: Platform.OS === 'ios' ? 60 : 44,
    paddingBottom: 24,
    paddingHorizontal: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a2a',
  },
  headerEye: {
    fontSize: 11,
    fontWeight: '600',
    color: '#f04e37',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  headerTitle: {
    fontSize: 30,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.5,
  },
  headerCount: {
    alignSelf: 'flex-start',
    marginTop: 12,
    backgroundColor: '#2a2a2a',
    borderRadius: 99,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: '#333333',
  },
  headerCountText: { fontSize: 12, color: '#888888', fontWeight: '600' },

  // ── List ─────────────────────────────────────────────
  list: { padding: 16, paddingBottom: 40 },

  // ── Card ─────────────────────────────────────────────
  card: {
    backgroundColor: '#242424',
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2e2e2e',
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
  },
  cardLetter: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#2e2e2e',
    borderWidth: 1,
    borderColor: '#383838',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardLetterText: {
    fontSize: 20,
    fontWeight: '800',
    color: '#f04e37',
  },
  cardInfo:     { flex: 1, gap: 3 },
  cardName:     { fontSize: 15, fontWeight: '700', color: '#ffffff', letterSpacing: -0.1 },
  cardLocation: { fontSize: 12, color: '#666666' },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 99,
    borderWidth: 1,
  },
  statusDot:  { width: 5, height: 5, borderRadius: 3 },
  statusText: { fontSize: 11, fontWeight: '700', letterSpacing: 0.2 },

  cardDivider: { height: 1, backgroundColor: '#2e2e2e', marginHorizontal: 16 },

  detailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 8,
    flexWrap: 'wrap',
  },
  chip: {
    backgroundColor: '#2a2a2a',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#333333',
  },
  chipText: { fontSize: 12, fontWeight: '600', color: '#aaaaaa' },

  // ── Empty ─────────────────────────────────────────────
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 60,
    paddingHorizontal: 40,
    gap: 12,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: '#242424',
    borderWidth: 1,
    borderColor: '#2e2e2e',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  emptyIconText: { fontSize: 22, fontWeight: '800', color: '#444444' },
  emptyTitle:    { fontSize: 18, fontWeight: '800', color: '#ffffff' },
  emptySub:      { fontSize: 14, color: '#666666', textAlign: 'center', lineHeight: 20 },
})