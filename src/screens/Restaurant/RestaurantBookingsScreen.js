import React, { useState, useEffect } from 'react'
import {
  View, Text, FlatList, StyleSheet,
  ActivityIndicator, RefreshControl,
  TouchableOpacity, Alert, Platform, TextInput, Modal, ScrollView
} from 'react-native'
import api from '../../services/api'

export default function RestaurantBookingsScreen() {
  const [reservations, setReservations] = useState([])
  const [tables, setTables] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [restaurantId, setRestaurantId] = useState(null)
  const [activeTab, setActiveTab] = useState('bookings')
  const [showAddTable, setShowAddTable] = useState(false)
  const [tableNumber, setTableNumber] = useState('')
  const [tableCapacity, setTableCapacity] = useState('')
  const [tableLoading, setTableLoading] = useState(false)

  // ─── Fetch My Restaurant ──────────────────────────────
  const fetchMyRestaurant = async () => {
    try {
      const res = await api.get('/restaurants/my/list')
      if (res.data.restaurants.length > 0) {
        const id = res.data.restaurants[0].id
        setRestaurantId(id)
        fetchReservations(id)
        fetchTables(id)
      } else {
        setLoading(false)
      }
    } catch (error) {
      console.error(error)
      setLoading(false)
    }
  }

  // ─── Fetch Reservations ───────────────────────────────
  const fetchReservations = async (rId) => {
    try {
      const res = await api.get(`/reservations/restaurant/${rId}`)
      setReservations(res.data.reservations)
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  // ─── Fetch Tables ─────────────────────────────────────
  const fetchTables = async (rId) => {
    try {
      const res = await api.get(`/tables/restaurant/${rId}`)
      setTables(res.data.tables)
    } catch (error) {
      console.error(error)
    }
  }

  useEffect(() => { fetchMyRestaurant() }, [])

  // ─── Update Reservation Status ────────────────────────
  const updateStatus = async (id, status) => {
    try {
      await api.put(`/reservations/${id}`, { status })
      fetchReservations(restaurantId)
    } catch (error) {
      Alert.alert('Error', 'Failed to update.')
    }
  }

  // ─── Add Table ────────────────────────────────────────
  const handleAddTable = async () => {
    if (!tableNumber || !tableCapacity) {
      return Alert.alert('Error', 'Table number and capacity are required.')
    }
    try {
      setTableLoading(true)
      await api.post('/tables', {
        restaurantId,
        tableNumber,
        capacity: parseInt(tableCapacity)
      })
      setTableNumber('')
      setTableCapacity('')
      setShowAddTable(false)
      fetchTables(restaurantId)
    } catch (error) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to add table.')
    } finally {
      setTableLoading(false)
    }
  }

  // ─── Toggle Table Availability ────────────────────────
  const toggleTable = async (table) => {
    try {
      await api.put(`/tables/${table.id}`, {
        isAvailable: !table.isAvailable
      })
      fetchTables(restaurantId)
    } catch (error) {
      Alert.alert('Error', 'Failed to update table.')
    }
  }

  // ─── Delete Table ─────────────────────────────────────
  const deleteTable = async (id) => {
    Alert.alert('Delete Table', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/tables/${id}`)
            fetchTables(restaurantId)
          } catch (error) {
            Alert.alert('Error', 'Failed to delete.')
          }
        }
      }
    ])
  }

  const statusColors = {
    pending: '#f59e0b',
    confirmed: '#10b981',
    rejected: '#f43f5e'
  }

  const statusBg = {
    pending: '#fef3c7',
    confirmed: '#d1fae5',
    rejected: '#fef2f4'
  }

  // ─── Reservation Card ─────────────────────────────────
  const renderReservation = ({ item }) => (
    <View style={s.card}>
      <View style={s.cardTop}>
        <View style={s.cardAvatar}>
          <Text style={s.cardAvatarText}>
            {item.user.name?.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={s.cardInfo}>
          <Text style={s.cardName}>{item.user.name}</Text>
          <Text style={s.cardEmail}>{item.user.email}</Text>
        </View>
        <View style={[s.statusBadge, { backgroundColor: statusBg[item.status] }]}>
          <Text style={[s.statusText, { color: statusColors[item.status] }]}>
            {item.status}
          </Text>
        </View>
      </View>

      <View style={s.cardDivider} />

      <View style={s.cardMeta}>
        <MetaItem icon="◫" value={item.date} />
        <MetaItem icon="◷" value={item.time} />
        <MetaItem icon="◎" value={`${item.guests} guests`} />
        {item.table && (
          <MetaItem icon="▦" value={`T-${item.table.tableNumber}`} />
        )}
      </View>

      {item.user.phone && (
        <Text style={s.cardPhone}>📞 {item.user.phone}</Text>
      )}

      {item.status === 'pending' && (
        <View style={s.actionRow}>
          <TouchableOpacity
            style={s.confirmBtn}
            onPress={() => updateStatus(item.id, 'confirmed')}
          >
            <Text style={s.confirmBtnText}>Confirm</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={s.rejectBtn}
            onPress={() => updateStatus(item.id, 'rejected')}
          >
            <Text style={s.rejectBtnText}>Reject</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  )

  // ─── Table Card ───────────────────────────────────────
  const renderTable = ({ item }) => (
    <View style={s.tableCard}>
      <View style={s.tableCardLeft}>
        <Text style={s.tableIcon}>🪑</Text>
        <View>
          <Text style={s.tableNumber}>Table T-{item.tableNumber}</Text>
          <Text style={s.tableCapacity}>{item.capacity} seats</Text>
        </View>
      </View>
      <View style={s.tableCardRight}>
        <TouchableOpacity
          style={[s.toggleBtn, item.isAvailable ? s.toggleBtnOn : s.toggleBtnOff]}
          onPress={() => toggleTable(item)}
        >
          <Text style={s.toggleBtnText}>
            {item.isAvailable ? 'Available' : 'Unavailable'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={s.deleteBtn}
          onPress={() => deleteTable(item.id)}
        >
          <Text style={s.deleteBtnText}>✕</Text>
        </TouchableOpacity>
      </View>
    </View>
  )

  if (loading) {
    return (
      <View style={s.centered}>
        <ActivityIndicator size="large" color="#f43f5e" />
      </View>
    )
  }

  const available = tables.filter(t => t.isAvailable).length
  const booked = tables.length - available
  const pending = reservations.filter(r => r.status === 'pending').length
  const confirmed = reservations.filter(r => r.status === 'confirmed').length

  return (
    <View style={s.root}>

      {/* ─── Header ──────────────────────────────── */}
      <View style={s.header}>
        <Text style={s.headerTitle}>My Restaurant</Text>
        <Text style={s.headerSub}>Manage bookings & tables</Text>
      </View>

      {/* ─── Stats Row ───────────────────────────── */}
      <View style={s.statsRow}>
        <View style={s.statCard}>
          <Text style={s.statNum}>{pending}</Text>
          <Text style={s.statLabel}>Pending</Text>
        </View>
        <View style={[s.statCard, s.statCardGreen]}>
          <Text style={[s.statNum, { color: '#10b981' }]}>{confirmed}</Text>
          <Text style={s.statLabel}>Confirmed</Text>
        </View>
        <View style={[s.statCard, s.statCardBlue]}>
          <Text style={[s.statNum, { color: '#3b82f6' }]}>{available}</Text>
          <Text style={s.statLabel}>Available</Text>
        </View>
        <View style={[s.statCard, s.statCardRed]}>
          <Text style={[s.statNum, { color: '#f43f5e' }]}>{booked}</Text>
          <Text style={s.statLabel}>Booked</Text>
        </View>
      </View>

      {/* ─── Tabs ────────────────────────────────── */}
      <View style={s.tabs}>
        <TouchableOpacity
          style={[s.tab, activeTab === 'bookings' && s.tabActive]}
          onPress={() => setActiveTab('bookings')}
        >
          <Text style={[s.tabText, activeTab === 'bookings' && s.tabTextActive]}>
            Bookings ({reservations.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[s.tab, activeTab === 'tables' && s.tabActive]}
          onPress={() => setActiveTab('tables')}
        >
          <Text style={[s.tabText, activeTab === 'tables' && s.tabTextActive]}>
            Tables ({tables.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* ─── Bookings Tab ────────────────────────── */}
      {activeTab === 'bookings' && (
        reservations.length === 0 ? (
          <View style={s.centered}>
            <Text style={s.emptyEmoji}>📭</Text>
            <Text style={s.emptyText}>No bookings yet</Text>
          </View>
        ) : (
          <FlatList
            data={reservations}
            keyExtractor={item => item.id.toString()}
            renderItem={renderReservation}
            contentContainerStyle={s.list}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => { setRefreshing(true); fetchReservations(restaurantId) }}
                colors={['#f43f5e']}
              />
            }
          />
        )
      )}

      {/* ─── Tables Tab ──────────────────────────── */}
      {activeTab === 'tables' && (
        <View style={{ flex: 1 }}>
          <TouchableOpacity
            style={s.addTableBtn}
            onPress={() => setShowAddTable(true)}
          >
            <Text style={s.addTableBtnText}>+ Add New Table</Text>
          </TouchableOpacity>

          {tables.length === 0 ? (
            <View style={s.centered}>
              <Text style={s.emptyEmoji}>🪑</Text>
              <Text style={s.emptyText}>No tables added yet</Text>
              <Text style={s.emptySubText}>Add tables for customers to book</Text>
            </View>
          ) : (
            <FlatList
              data={tables}
              keyExtractor={item => item.id.toString()}
              renderItem={renderTable}
              contentContainerStyle={s.list}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => { setRefreshing(true); fetchTables(restaurantId) }}
                  colors={['#f43f5e']}
                />
              }
            />
          )}
        </View>
      )}

      {/* ─── Add Table Modal ─────────────────────── */}
      <Modal
        visible={showAddTable}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAddTable(false)}
      >
        <View style={s.modalOverlay}>
          <View style={s.modalBox}>
            <Text style={s.modalTitle}>Add New Table</Text>
            <View style={s.modalDivider} />

            <Text style={s.inputLabel}>Table Number</Text>
            <TextInput
              style={s.input}
              placeholder="e.g. 1, 2, A1, VIP-1"
              placeholderTextColor="#b0bec5"
              value={tableNumber}
              onChangeText={setTableNumber}
            />

            <Text style={s.inputLabel}>Seating Capacity</Text>
            <TextInput
              style={s.input}
              placeholder="e.g. 2, 4, 6"
              placeholderTextColor="#b0bec5"
              value={tableCapacity}
              onChangeText={setTableCapacity}
              keyboardType="numeric"
            />

            <View style={s.modalActions}>
              <TouchableOpacity
                style={s.modalCancelBtn}
                onPress={() => setShowAddTable(false)}
              >
                <Text style={s.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={s.modalConfirmBtn}
                onPress={handleAddTable}
                disabled={tableLoading}
              >
                {tableLoading
                  ? <ActivityIndicator color="#fff" size="small" />
                  : <Text style={s.modalConfirmText}>Add Table</Text>
                }
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

    </View>
  )
}

function MetaItem({ icon, value }) {
  return (
    <View style={s.metaItem}>
      <Text style={s.metaIcon}>{icon}</Text>
      <Text style={s.metaValue}>{value}</Text>
    </View>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f5f4f0' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  // ─── Header ───────────────────────────────────────────
  header: {
    backgroundColor: '#f43f5e',
    paddingTop: Platform.OS === 'ios' ? 54 : 50,
    paddingBottom: 20,
    paddingHorizontal: 24
  },
  headerTitle: { fontSize: 24, fontWeight: '800', color: '#fff', letterSpacing: -0.3 },
  headerSub: { fontSize: 14, color: 'rgba(255,255,255,0.75)', marginTop: 4 },

  // ─── Stats ────────────────────────────────────────────
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 10
  },
  statCard: {
    flex: 1, backgroundColor: '#fff',
    borderRadius: 14, padding: 12,
    alignItems: 'center',
    borderWidth: 1, borderColor: '#fef2f4',
    shadowColor: '#f43f5e', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 4, elevation: 1
  },
  statCardGreen: { borderColor: '#d1fae5' },
  statCardBlue: { borderColor: '#dbeafe' },
  statCardRed: { borderColor: '#fef2f4' },
  statNum: { fontSize: 22, fontWeight: '800', color: '#f43f5e' },
  statLabel: { fontSize: 11, color: '#94a3b8', marginTop: 2, fontWeight: '600' },

  // ─── Tabs ─────────────────────────────────────────────
  tabs: {
    flexDirection: 'row',
    marginHorizontal: 16,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 4,
    marginBottom: 12,
    borderWidth: 1, borderColor: '#eef0f4'
  },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  tabActive: { backgroundColor: '#f43f5e' },
  tabText: { fontSize: 13, fontWeight: '700', color: '#94a3b8' },
  tabTextActive: { color: '#fff' },

  // ─── List ─────────────────────────────────────────────
  list: { padding: 16, paddingTop: 4 },

  // ─── Reservation Card ─────────────────────────────────
  card: {
    backgroundColor: '#fff', borderRadius: 18,
    padding: 16, marginBottom: 14,
    borderWidth: 1, borderColor: '#eef0f4',
    shadowColor: '#64748b', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 6, elevation: 2
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cardAvatar: {
    width: 42, height: 42, borderRadius: 12,
    backgroundColor: '#fef2f4',
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: 'rgba(244,63,94,0.12)'
  },
  cardAvatarText: { fontSize: 18, fontWeight: '800', color: '#f43f5e' },
  cardInfo: { flex: 1 },
  cardName: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  cardEmail: { fontSize: 12, color: '#94a3b8', marginTop: 2 },
  statusBadge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  statusText: { fontSize: 12, fontWeight: '700', textTransform: 'capitalize' },
  cardDivider: { height: 1, backgroundColor: '#f0f2f5', marginVertical: 12 },
  cardMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaIcon: { fontSize: 12, color: '#f43f5e' },
  metaValue: { fontSize: 13, color: '#64748b', fontWeight: '600' },
  cardPhone: { fontSize: 13, color: '#94a3b8', marginTop: 8 },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  confirmBtn: {
    flex: 1, backgroundColor: '#10b981',
    borderRadius: 10, paddingVertical: 10, alignItems: 'center'
  },
  confirmBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  rejectBtn: {
    flex: 1, backgroundColor: '#fef2f4',
    borderRadius: 10, paddingVertical: 10, alignItems: 'center',
    borderWidth: 1, borderColor: '#fecdd3'
  },
  rejectBtnText: { color: '#f43f5e', fontWeight: '700', fontSize: 13 },

  // ─── Table Card ───────────────────────────────────────
  addTableBtn: {
    marginHorizontal: 16, marginBottom: 12,
    backgroundColor: '#f43f5e', borderRadius: 12,
    paddingVertical: 12, alignItems: 'center',
    shadowColor: '#f43f5e', shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2, shadowRadius: 6, elevation: 3
  },
  addTableBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  tableCard: {
    backgroundColor: '#fff', borderRadius: 14,
    padding: 16, marginBottom: 10,
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1, borderColor: '#eef0f4',
    shadowColor: '#64748b', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04, shadowRadius: 3, elevation: 1
  },
  tableCardLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tableIcon: { fontSize: 28 },
  tableNumber: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  tableCapacity: { fontSize: 12, color: '#94a3b8', marginTop: 2 },
  tableCardRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  toggleBtn: { borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  toggleBtnOn: { backgroundColor: '#d1fae5' },
  toggleBtnOff: { backgroundColor: '#fef2f4' },
  toggleBtnText: { fontSize: 12, fontWeight: '700', color: '#0f172a' },
  deleteBtn: {
    width: 32, height: 32, borderRadius: 8,
    backgroundColor: '#fef2f4',
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: '#fecdd3'
  },
  deleteBtnText: { color: '#f43f5e', fontWeight: '700', fontSize: 13 },

  // ─── Empty ────────────────────────────────────────────
  emptyEmoji: { fontSize: 48, marginBottom: 12 },
  emptyText: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  emptySubText: { fontSize: 13, color: '#94a3b8', marginTop: 4 },

  // ─── Modal ────────────────────────────────────────────
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end'
  },
  modalBox: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 24, paddingBottom: 40
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#0f172a' },
  modalDivider: { height: 1, backgroundColor: '#f0f2f5', marginVertical: 16 },
  inputLabel: { fontSize: 13, fontWeight: '600', color: '#64748b', marginBottom: 6 },
  input: {
    backgroundColor: '#f8fafc', borderRadius: 12,
    paddingHorizontal: 16, paddingVertical: 12,
    fontSize: 15, color: '#0f172a',
    borderWidth: 1.5, borderColor: '#eef0f4',
    marginBottom: 14
  },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  modalCancelBtn: {
    flex: 1, backgroundColor: '#f1f5f9',
    borderRadius: 12, paddingVertical: 14, alignItems: 'center'
  },
  modalCancelText: { fontWeight: '700', color: '#64748b', fontSize: 14 },
  modalConfirmBtn: {
    flex: 1, backgroundColor: '#f43f5e',
    borderRadius: 12, paddingVertical: 14, alignItems: 'center',
    shadowColor: '#f43f5e', shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25, shadowRadius: 6, elevation: 3
  },
  modalConfirmText: { fontWeight: '700', color: '#fff', fontSize: 14 }
})