import React, { useState, useEffect, useCallback } from 'react'
import {
  View, Text, FlatList, StyleSheet,
  ActivityIndicator, RefreshControl, TouchableOpacity,
  Platform, Alert, TextInput, ScrollView, KeyboardAvoidingView
} from 'react-native'
import api from '../../services/api'

const STATUS = {
  pending:   { label: 'Pending',   bg: 'rgba(245,158,11,0.1)',  color: '#f59e0b', border: 'rgba(245,158,11,0.25)' },
  confirmed: { label: 'Confirmed', bg: 'rgba(16,185,129,0.1)',  color: '#10b981', border: 'rgba(16,185,129,0.25)' },
  cancelled: { label: 'Cancelled', bg: 'rgba(244,63,94,0.1)',   color: '#f43f5e', border: 'rgba(244,63,94,0.25)' },
  completed: { label: 'Completed', bg: 'rgba(59,130,246,0.1)',  color: '#3b82f6', border: 'rgba(59,130,246,0.25)' },
  no_show:   { label: 'No Show',   bg: 'rgba(100,116,139,0.1)', color: '#64748b', border: 'rgba(100,116,139,0.25)' },
}

export default function RestaurantBookingsScreen() {
  const [reservations, setReservations] = useState([])
  const [loading, setLoading]           = useState(true)
  const [refreshing, setRefreshing]     = useState(false)
  const [filter, setFilter]             = useState('all')
  const [updatingId, setUpdatingId]     = useState(null)

  // ── Add Table state ──────────────────────────────────────────
  const [activeTab, setActiveTab]       = useState('bookings') // 'bookings' | 'tables'
  const [tables, setTables]             = useState([])
  const [loadingTables, setLoadingTables] = useState(false)
  const [showAddForm, setShowAddForm]   = useState(false)
  const [newTable, setNewTable]         = useState({ tableNumber: '', capacity: '4' })
  const [saving, setSaving]             = useState(false)
  const [tableUpdatingId, setTableUpdatingId] = useState(null)
  // ─────────────────────────────────────────────────────────────

  const fetchReservations = useCallback(async () => {
    try {
      const res = await api.get('/reservations/restaurant')
      setReservations(res.data.reservations || [])
    } catch (err) {
      console.error('Fetch error:', err)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  const fetchTables = useCallback(async () => {
    setLoadingTables(true)
    try {
      const res = await api.get('/restaurants/my/tables')
      setTables(res.data.tables || [])
    } catch (err) {
      console.error('Tables fetch error:', err)
    } finally {
      setLoadingTables(false)
    }
  }, [])

  useEffect(() => { fetchReservations() }, [fetchReservations])
  useEffect(() => {
    if (activeTab === 'tables') fetchTables()
  }, [activeTab, fetchTables])

  // ── Reservation actions ──────────────────────────────────────
  const updateStatus = async (id, newStatus) => {
    Alert.alert(
      'Update Status',
      `Mark this reservation as "${newStatus}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            try {
              setUpdatingId(id)
              await api.patch(`/reservations/${id}/status`, { status: newStatus })
              setReservations(prev =>
                prev.map(r => r.id === id ? { ...r, status: newStatus } : r)
              )
            } catch (err) {
              Alert.alert('Error', err.response?.data?.message || 'Update failed.')
            } finally {
              setUpdatingId(null)
            }
          },
        },
      ]
    )
  }

  // ── Table actions ────────────────────────────────────────────
  const handleAddTable = async () => {
    if (!newTable.tableNumber.trim() || !newTable.capacity) {
      Alert.alert('Validation', 'Please fill in all fields.')
      return
    }
    setSaving(true)
    try {
      await api.post('/restaurants/my/tables', {
        tableNumber: newTable.tableNumber.trim(),
        capacity: parseInt(newTable.capacity),
      })
      setNewTable({ tableNumber: '', capacity: '4' })
      setShowAddForm(false)
      fetchTables()
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to add table.')
    } finally {
      setSaving(false)
    }
  }

  const handleStatusChange = async (tableId, status) => {
    setTableUpdatingId(tableId)
    try {
      await api.put(`/restaurants/my/tables/${tableId}`, { status })
      setTables(prev => prev.map(t => t.id === tableId ? { ...t, status } : t))
    } catch {
      Alert.alert('Error', 'Failed to update table status.')
    } finally {
      setTableUpdatingId(null)
    }
  }

  const handleDeleteTable = (tableId) => {
    Alert.alert('Delete Table', 'Are you sure you want to delete this table?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          setTableUpdatingId(tableId)
          try {
            await api.delete(`/restaurants/my/tables/${tableId}`)
            setTables(prev => prev.filter(t => t.id !== tableId))
          } catch {
            Alert.alert('Error', 'Failed to delete table.')
          } finally {
            setTableUpdatingId(null)
          }
        }
      }
    ])
  }

  // ── Derived data ─────────────────────────────────────────────
  const filtered = filter === 'all'
    ? reservations
    : reservations.filter(r => r.status === filter)

  const counts = {
    all:       reservations.length,
    pending:   reservations.filter(r => r.status === 'pending').length,
    confirmed: reservations.filter(r => r.status === 'confirmed').length,
    completed: reservations.filter(r => r.status === 'completed').length,
  }

  const tableStatusColor = {
    available: { color: '#10b981', bg: 'rgba(16,185,129,0.1)', label: 'Available' },
    reserved:  { color: '#f59e0b', bg: 'rgba(245,158,11,0.1)', label: 'Reserved'  },
    occupied:  { color: '#f43f5e', bg: 'rgba(244,63,94,0.1)',  label: 'Occupied'  },
  }

  // ── Render reservation card ──────────────────────────────────
  const renderItem = ({ item }) => {
    const st = STATUS[item.status] || STATUS.pending
    const isUpdating = updatingId === item.id
    return (
      <View style={s.card}>
        <View style={s.cardTop}>
          <View style={s.guestAvatar}>
            <Text style={s.guestAvatarText}>
              {item.user?.name?.charAt(0)?.toUpperCase() ?? item.customerName?.charAt(0)?.toUpperCase() ?? 'G'}
            </Text>
          </View>
          <View style={s.cardInfo}>
            <Text style={s.guestName} numberOfLines={1}>
              {item.user?.name || item.customerName || 'Walk-in Guest'}
            </Text>
            <Text style={s.guestEmail} numberOfLines={1}>
              {item.user?.email || item.customerPhone || '—'}
            </Text>
          </View>
          <View style={[s.statusBadge, { backgroundColor: st.bg, borderColor: st.border }]}>
            <View style={[s.statusDot, { backgroundColor: st.color }]} />
            <Text style={[s.statusText, { color: st.color }]}>{st.label}</Text>
          </View>
        </View>

        <View style={s.divider} />

        <View style={s.detailsRow}>
          <Chip icon="◫" value={item.date} />
          <Chip icon="◷" value={item.time} />
          <Chip icon="◉" value={`${item.guests} guests`} />
        </View>

        {item.status === 'pending' && (
          <View style={s.actions}>
            {isUpdating ? (
              <ActivityIndicator color="#f43f5e" style={{ padding: 8 }} />
            ) : (
              <>
                <TouchableOpacity style={s.actionConfirm} onPress={() => updateStatus(item.id, 'confirmed')} activeOpacity={0.85}>
                  <Text style={s.actionConfirmText}>✓  Confirm</Text>
                </TouchableOpacity>
                <TouchableOpacity style={s.actionCancel} onPress={() => updateStatus(item.id, 'cancelled')} activeOpacity={0.85}>
                  <Text style={s.actionCancelText}>✕  Cancel</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        )}

        {item.status === 'confirmed' && (
          <View style={s.actions}>
            {isUpdating ? (
              <ActivityIndicator color="#3b82f6" style={{ padding: 8 }} />
            ) : (
              <TouchableOpacity style={s.actionComplete} onPress={() => updateStatus(item.id, 'completed')} activeOpacity={0.85}>
                <Text style={s.actionCompleteText}>Mark as Completed</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    )
  }

  // ── Render table card ────────────────────────────────────────
  const renderTableItem = ({ item }) => {
    const sc = tableStatusColor[item.status] || tableStatusColor.available
    const isUpdating = tableUpdatingId === item.id
    return (
      <View style={[s.tableCard, { borderColor: sc.color + '40' }]}>
        <View style={s.tableCardTop}>
          <View style={s.tableNumBox}>
            <Text style={s.tableNumText}>{item.tableNumber}</Text>
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={s.tableCapacity}>{item.capacity} seats</Text>
            <View style={[s.tableStatusBadge, { backgroundColor: sc.bg }]}>
              <View style={[s.statusDot, { backgroundColor: sc.color }]} />
              <Text style={[s.statusText, { color: sc.color }]}>{sc.label}</Text>
            </View>
          </View>
          {isUpdating
            ? <ActivityIndicator color="#f43f5e" />
            : (
              <TouchableOpacity style={s.deleteBtn} onPress={() => handleDeleteTable(item.id)} activeOpacity={0.8}>
                <Text style={s.deleteBtnText}>✕</Text>
              </TouchableOpacity>
            )
          }
        </View>

        {/* Status selector */}
        <View style={s.tableStatusRow}>
          {['available', 'reserved', 'occupied'].map(st => {
            const stc = tableStatusColor[st]
            const active = item.status === st
            return (
              <TouchableOpacity
                key={st}
                style={[s.stBtn, active && { backgroundColor: stc.bg, borderColor: stc.color + '60' }]}
                onPress={() => !active && handleStatusChange(item.id, st)}
                activeOpacity={0.8}
                disabled={isUpdating}
              >
                <Text style={[s.stBtnText, active && { color: stc.color }]}>
                  {stc.label}
                </Text>
              </TouchableOpacity>
            )
          })}
        </View>
      </View>
    )
  }

  // ── Loading screen ───────────────────────────────────────────
  if (loading) {
    return (
      <View style={s.loadingScreen}>
        <ActivityIndicator size="large" color="#f43f5e" />
        <Text style={s.loadingText}>Loading bookings…</Text>
      </View>
    )
  }

  // ── Main render ──────────────────────────────────────────────
  return (
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>

      {/* ── Header ── */}
      <View style={s.header}>
        <Text style={s.headerEye}>Restaurant Panel</Text>
        <Text style={s.headerTitle}>
          {activeTab === 'bookings' ? 'Bookings' : 'My Tables'}
        </Text>

        {/* Summary boxes */}
        {activeTab === 'bookings' && (
          <View style={s.summaryRow}>
            <SummaryBox label="Total"     value={counts.all}       color="#fff"     />
            <SummaryBox label="Pending"   value={counts.pending}   color="#f59e0b"  />
            <SummaryBox label="Confirmed" value={counts.confirmed} color="#10b981"  />
            <SummaryBox label="Done"      value={counts.completed} color="#3b82f6"  />
          </View>
        )}
        {activeTab === 'tables' && (
          <View style={s.summaryRow}>
            <SummaryBox label="Total"     value={tables.length}                                          color="#fff"    />
            <SummaryBox label="Available" value={tables.filter(t => t.status === 'available').length}   color="#10b981" />
            <SummaryBox label="Reserved"  value={tables.filter(t => t.status === 'reserved').length}    color="#f59e0b" />
            <SummaryBox label="Occupied"  value={tables.filter(t => t.status === 'occupied').length}    color="#f43f5e" />
          </View>
        )}
      </View>

      {/* ── Tab switcher ── */}
      <View style={s.tabRow}>
        <TouchableOpacity
          style={[s.tabBtn, activeTab === 'bookings' && s.tabBtnActive]}
          onPress={() => setActiveTab('bookings')}
          activeOpacity={0.8}
        >
          <Text style={[s.tabBtnText, activeTab === 'bookings' && s.tabBtnTextActive]}>Bookings</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[s.tabBtn, activeTab === 'tables' && s.tabBtnActive]}
          onPress={() => setActiveTab('tables')}
          activeOpacity={0.8}
        >
          <Text style={[s.tabBtnText, activeTab === 'tables' && s.tabBtnTextActive]}>Tables</Text>
        </TouchableOpacity>
      </View>

      {/* ══════════════ BOOKINGS TAB ══════════════ */}
      {activeTab === 'bookings' && (
        <>
          {/* Filter tabs */}
          <View style={s.filterRow}>
            {['all', 'pending', 'confirmed', 'completed'].map(f => (
              <TouchableOpacity
                key={f}
                style={[s.filterTab, filter === f && s.filterTabActive]}
                onPress={() => setFilter(f)}
                activeOpacity={0.8}
              >
                <Text style={[s.filterTabText, filter === f && s.filterTabTextActive]}>
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                  {counts[f] > 0 ? ` (${counts[f]})` : ''}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {filtered.length === 0 ? (
            <View style={s.empty}>
              <View style={s.emptyIcon}><Text style={s.emptyIconText}>▤</Text></View>
              <Text style={s.emptyTitle}>No {filter === 'all' ? '' : filter} bookings</Text>
              <Text style={s.emptySub}>Pull down to refresh</Text>
            </View>
          ) : (
            <FlatList
              data={filtered}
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
        </>
      )}

      {/* ══════════════ TABLES TAB ══════════════ */}
      {activeTab === 'tables' && (
        <View style={{ flex: 1 }}>

          {/* Add Table button row */}
          <View style={s.tableHeaderRow}>
            <Text style={s.tableHeaderCount}>{tables.length} tables</Text>
            <TouchableOpacity
              style={s.addTableBtn}
              onPress={() => setShowAddForm(v => !v)}
              activeOpacity={0.85}
            >
              <Text style={s.addTableBtnText}>{showAddForm ? '✕  Cancel' : '+  Add Table'}</Text>
            </TouchableOpacity>
          </View>

          {/* ── Add Table form ── */}
          {showAddForm && (
            <View style={s.addForm}>
              <Text style={s.addFormTitle}>New Table</Text>

              <Text style={s.addFormLabel}>Table Number / Name *</Text>
              <TextInput
                style={s.addFormInput}
                placeholder="e.g. T1, VIP-1, Garden-3"
                placeholderTextColor="#94a3b8"
                value={newTable.tableNumber}
                onChangeText={v => setNewTable(p => ({ ...p, tableNumber: v }))}
              />

              <Text style={s.addFormLabel}>Capacity (seats) *</Text>
              <TextInput
                style={s.addFormInput}
                placeholder="4"
                placeholderTextColor="#94a3b8"
                keyboardType="numeric"
                value={newTable.capacity}
                onChangeText={v => setNewTable(p => ({ ...p, capacity: v }))}
              />

              <TouchableOpacity
                style={[s.saveTableBtn, saving && { opacity: 0.6 }]}
                onPress={handleAddTable}
                disabled={saving}
                activeOpacity={0.85}
              >
                {saving
                  ? <ActivityIndicator color="#fff" />
                  : <Text style={s.saveTableBtnText}>Save Table</Text>
                }
              </TouchableOpacity>
            </View>
          )}

          {/* ── Tables list ── */}
          {loadingTables ? (
            <View style={s.loadingScreen}>
              <ActivityIndicator color="#f43f5e" />
              <Text style={s.loadingText}>Loading tables…</Text>
            </View>
          ) : tables.length === 0 ? (
            <View style={s.empty}>
              <View style={s.emptyIcon}><Text style={s.emptyIconText}>◫</Text></View>
              <Text style={s.emptyTitle}>No tables added yet</Text>
              <Text style={s.emptySub}>Tap "+ Add Table" to create one</Text>
            </View>
          ) : (
            <FlatList
              data={tables}
              keyExtractor={item => item.id.toString()}
              renderItem={renderTableItem}
              contentContainerStyle={s.list}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={false}
                  onRefresh={fetchTables}
                  tintColor="#f43f5e"
                  colors={['#f43f5e']}
                />
              }
            />
          )}
        </View>
      )}

    </KeyboardAvoidingView>
  )
}

// ── Helper components ────────────────────────────────────────────
function Chip({ icon, value }) {
  return (
    <View style={s.chip}>
      <Text style={s.chipIcon}>{icon}</Text>
      <Text style={s.chipText}>{value}</Text>
    </View>
  )
}

function SummaryBox({ label, value, color }) {
  return (
    <View style={s.summaryBox}>
      <Text style={[s.summaryValue, { color }]}>{value}</Text>
      <Text style={s.summaryLabel}>{label}</Text>
    </View>
  )
}

// ── Styles ───────────────────────────────────────────────────────
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f5f4f0' },
  loadingScreen: { flex: 1, backgroundColor: '#f5f4f0', justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { fontSize: 13, color: '#94a3b8' },

  // Header
  header: {
    backgroundColor: '#f43f5e',
    paddingTop: Platform.OS === 'ios' ? 60 : 44,
    paddingBottom: 20, paddingHorizontal: 24,
  },
  headerEye: { fontSize: 11, fontWeight: '600', color: 'rgba(255,255,255,0.65)', letterSpacing: 0.3, textTransform: 'uppercase', marginBottom: 4 },
  headerTitle: { fontSize: 28, fontWeight: '800', color: '#fff', letterSpacing: -0.4, marginBottom: 14 },

  // Summary boxes
  summaryRow: { flexDirection: 'row', gap: 8 },
  summaryBox: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.18)', borderRadius: 12,
    paddingVertical: 10, paddingHorizontal: 8, alignItems: 'center',
  },
  summaryValue: { fontSize: 20, fontWeight: '800', color: '#fff' },
  summaryLabel: { fontSize: 10, color: 'rgba(255,255,255,0.6)', fontWeight: '600', marginTop: 2 },

  // Tab switcher (Bookings / Tables)
  tabRow: {
    flexDirection: 'row', backgroundColor: '#fff',
    paddingHorizontal: 16, paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: '#eef0f4', gap: 8,
  },
  tabBtn: {
    flex: 1, paddingVertical: 9, borderRadius: 99,
    alignItems: 'center', borderWidth: 1, borderColor: '#eef0f4',
    backgroundColor: '#f8f9fb',
  },
  tabBtnActive: { backgroundColor: '#f43f5e', borderColor: '#f43f5e' },
  tabBtnText: { fontSize: 13, fontWeight: '700', color: '#64748b' },
  tabBtnTextActive: { color: '#fff' },

  // Filter tabs
  filterRow: {
    flexDirection: 'row', backgroundColor: '#fff',
    paddingHorizontal: 16, paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: '#eef0f4', gap: 8,
  },
  filterTab: {
    paddingHorizontal: 14, paddingVertical: 7,
    borderRadius: 99, borderWidth: 1, borderColor: '#eef0f4',
    backgroundColor: '#f8f9fb',
  },
  filterTabActive: { backgroundColor: '#f43f5e', borderColor: '#f43f5e' },
  filterTabText: { fontSize: 12, fontWeight: '600', color: '#64748b' },
  filterTabTextActive: { color: '#fff' },

  list: { padding: 16, paddingBottom: 40 },

  // Reservation card
  card: {
    backgroundColor: '#fff', borderRadius: 18, marginBottom: 14,
    borderWidth: 1, borderColor: '#eef0f4',
    shadowColor: '#64748b', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07, shadowRadius: 8, elevation: 2,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  guestAvatar: {
    width: 44, height: 44, borderRadius: 13,
    backgroundColor: '#fef2f4', borderWidth: 1, borderColor: 'rgba(244,63,94,0.12)',
    justifyContent: 'center', alignItems: 'center',
  },
  guestAvatarText: { fontSize: 18, fontWeight: '800', color: '#f43f5e' },
  cardInfo: { flex: 1, gap: 3 },
  guestName: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  guestEmail: { fontSize: 12, color: '#94a3b8' },
  statusBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 99, borderWidth: 1,
  },
  statusDot: { width: 5, height: 5, borderRadius: 3 },
  statusText: { fontSize: 11, fontWeight: '700', letterSpacing: 0.1 },
  divider: { height: 1, backgroundColor: '#f5f6f8', marginHorizontal: 16 },
  detailsRow: { flexDirection: 'row', padding: 16, gap: 8, flexWrap: 'wrap' },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: '#f8f9fb', borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 6,
    borderWidth: 1, borderColor: '#eef0f4',
  },
  chipIcon: { fontSize: 12, color: '#f43f5e', lineHeight: 16 },
  chipText: { fontSize: 12, fontWeight: '600', color: '#64748b' },
  actions: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingBottom: 14 },
  actionConfirm: { flex: 1, backgroundColor: '#10b981', borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  actionConfirmText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  actionCancel: {
    flex: 1, backgroundColor: 'rgba(244,63,94,0.08)', borderRadius: 10,
    paddingVertical: 10, alignItems: 'center',
    borderWidth: 1, borderColor: 'rgba(244,63,94,0.2)',
  },
  actionCancelText: { color: '#f43f5e', fontWeight: '700', fontSize: 13 },
  actionComplete: {
    flex: 1, backgroundColor: 'rgba(59,130,246,0.08)', borderRadius: 10,
    paddingVertical: 10, alignItems: 'center',
    borderWidth: 1, borderColor: 'rgba(59,130,246,0.2)',
  },
  actionCompleteText: { color: '#3b82f6', fontWeight: '700', fontSize: 13 },

  // Tables tab
  tableHeaderRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 14,
  },
  tableHeaderCount: { fontSize: 13, color: '#64748b', fontWeight: '600' },
  addTableBtn: {
    backgroundColor: '#f43f5e', borderRadius: 10,
    paddingHorizontal: 16, paddingVertical: 9,
  },
  addTableBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },

  // Add Table form
  addForm: {
    backgroundColor: '#fff', marginHorizontal: 16, marginBottom: 16,
    borderRadius: 18, padding: 20,
    borderWidth: 1, borderColor: '#eef0f4',
    shadowColor: '#64748b', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07, shadowRadius: 8, elevation: 2,
  },
  addFormTitle: { fontSize: 16, fontWeight: '800', color: '#0f172a', marginBottom: 16 },
  addFormLabel: { fontSize: 12, fontWeight: '600', color: '#64748b', marginBottom: 6 },
  addFormInput: {
    backgroundColor: '#f8f9fb', borderRadius: 10,
    borderWidth: 1, borderColor: '#eef0f4',
    paddingHorizontal: 14, paddingVertical: 11,
    fontSize: 14, color: '#0f172a', marginBottom: 14,
  },
  saveTableBtn: {
    backgroundColor: '#f43f5e', borderRadius: 12,
    paddingVertical: 13, alignItems: 'center', marginTop: 4,
  },
  saveTableBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },

  // Table card
  tableCard: {
    backgroundColor: '#fff', borderRadius: 18, marginBottom: 12,
    borderWidth: 1.5, padding: 16,
    shadowColor: '#64748b', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  tableCardTop: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  tableNumBox: {
    width: 50, height: 50, borderRadius: 14,
    backgroundColor: '#fef2f4', borderWidth: 1, borderColor: 'rgba(244,63,94,0.15)',
    justifyContent: 'center', alignItems: 'center',
  },
  tableNumText: { fontSize: 16, fontWeight: '800', color: '#f43f5e' },
  tableCapacity: { fontSize: 12, color: '#94a3b8', marginBottom: 6 },
  tableStatusBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: 99, alignSelf: 'flex-start',
  },
  deleteBtn: {
    width: 34, height: 34, borderRadius: 10,
    backgroundColor: 'rgba(244,63,94,0.08)',
    borderWidth: 1, borderColor: 'rgba(244,63,94,0.2)',
    justifyContent: 'center', alignItems: 'center',
  },
  deleteBtnText: { fontSize: 13, color: '#f43f5e', fontWeight: '700' },
  tableStatusRow: { flexDirection: 'row', gap: 8 },
  stBtn: {
    flex: 1, paddingVertical: 8, borderRadius: 9,
    alignItems: 'center', borderWidth: 1, borderColor: '#eef0f4',
    backgroundColor: '#f8f9fb',
  },
  stBtnText: { fontSize: 11, fontWeight: '700', color: '#94a3b8' },

  // Empty
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12, paddingBottom: 60 },
  emptyIcon: {
    width: 64, height: 64, borderRadius: 20,
    backgroundColor: '#fef2f4', borderWidth: 1,
    borderColor: 'rgba(244,63,94,0.1)',
    justifyContent: 'center', alignItems: 'center', marginBottom: 4,
  },
  emptyIconText: { fontSize: 28, color: '#fecdd3' },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: '#0f172a' },
  emptySub: { fontSize: 14, color: '#94a3b8' },
})