import React, { useState, useEffect } from 'react'
import {
  View, Text, FlatList, StyleSheet,
  ActivityIndicator, RefreshControl, Platform
} from 'react-native'
import api from '../../services/api'

/* ─── Palette ─────────────────────────────────────────────────────────── */
const BG     = '#000000'
const CARD   = '#0a0a0a'
const BORDER = '#181818'
const ACCENT = '#E8472A'
const TXT    = '#F0EDE8'
const SUB    = '#666'
const SUB2   = '#333'

const STATUS = {
  pending:   { label: 'pending',   color: ACCENT,    border: 'rgba(232,71,42,0.3)'   },
  confirmed: { label: 'confirmed', color: '#6fcf97', border: 'rgba(111,207,151,0.3)' },
  cancelled: { label: 'cancelled', color: '#555',    border: '#222'                   },
  completed: { label: 'completed', color: '#888',    border: '#222'                   },
  no_show:   { label: 'no show',   color: '#444',    border: '#1e1e1e'                },
  rejected:  { label: 'rejected',  color: '#555',    border: '#222'                   },
}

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

  const renderItem = ({ item, index }) => {
    const st = STATUS[item.status] || STATUS.pending
    return (
      <View>
        {index > 0 && <View style={s.itemDivider} />}
        <View style={s.item}>

          {/* Left — monogram */}
          <View style={s.monogram}>
            <Text style={s.monogramTxt}>
              {item.restaurant?.name?.charAt(0)?.toUpperCase() ?? 'R'}
            </Text>
          </View>

          {/* Center — info */}
          <View style={s.itemInfo}>
            <Text style={s.itemName} numberOfLines={1}>
              {item.restaurant?.name || 'Restaurant'}
            </Text>
            <Text style={s.itemMeta}>
              {formatDate(item.date)}  ·  {item.time}  ·  {item.guests} guests
            </Text>
          </View>

          {/* Right — status */}
          <View style={[s.statusPill, { borderColor: st.border }]}>
            <Text style={[s.statusTxt, { color: st.color }]}>{st.label}</Text>
          </View>

        </View>
      </View>
    )
  }

  if (loading) {
    return (
      <View style={s.loadingScreen}>
        <ActivityIndicator size="small" color={ACCENT} />
      </View>
    )
  }

  return (
    <View style={s.root}>

      {/* ── Header ── */}
      <View style={s.header}>
        <Text style={s.headerLabel}>bookings</Text>
        {reservations.length > 0 && (
          <Text style={s.headerCount}>{reservations.length}</Text>
        )}
      </View>

      {reservations.length === 0 ? (
        <View style={s.empty}>
          <Text style={s.emptyTitle}>no bookings yet</Text>
          <Text style={s.emptySub}>your reservations will appear here</Text>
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
              tintColor={ACCENT}
              colors={[ACCENT]}
            />
          }
        />
      )}
    </View>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },

  loadingScreen: {
    flex: 1, backgroundColor: BG,
    justifyContent: 'center', alignItems: 'center',
  },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 60 : 44,
    paddingBottom: 20, paddingHorizontal: 24,
    borderBottomWidth: 1, borderBottomColor: BORDER,
  },
  headerLabel: {
    fontSize: 11, color: SUB,
    letterSpacing: 3, textTransform: 'uppercase',
  },
  headerCount: {
    fontSize: 11, color: SUB2, letterSpacing: 1,
  },

  list: { paddingBottom: 60 },

  itemDivider: { height: 1, backgroundColor: BORDER, marginHorizontal: 24 },

  item: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 24, paddingVertical: 18, gap: 14,
  },

  monogram: {
    width: 40, height: 40, borderRadius: 12,
    borderWidth: 1, borderColor: BORDER,
    justifyContent: 'center', alignItems: 'center',
  },
  monogramTxt: { fontSize: 16, fontWeight: '300', color: ACCENT },

  itemInfo:  { flex: 1, gap: 4 },
  itemName:  { fontSize: 14, fontWeight: '300', color: TXT, letterSpacing: 0.1 },
  itemMeta:  { fontSize: 11, color: SUB, letterSpacing: 0.2 },

  statusPill: {
    borderWidth: 1, borderRadius: 6,
    paddingHorizontal: 8, paddingVertical: 4,
  },
  statusTxt: {
    fontSize: 9, fontWeight: '600',
    letterSpacing: 0.8, textTransform: 'uppercase',
  },

  empty: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
    paddingBottom: 80, gap: 8,
  },
  emptyTitle: { fontSize: 15, fontWeight: '300', color: TXT, letterSpacing: 0.3 },
  emptySub:   { fontSize: 12, color: SUB2, letterSpacing: 0.2 },
})