import React, { useState, useEffect } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Platform, ActivityIndicator
} from 'react-native'
import { getUser, removeAuth } from '../../store/authStore'
import api from '../../services/api'

const STATUS_COLOR = {
  pending:   { color: '#f04e37', bg: 'rgba(240,78,55,0.12)',  border: 'rgba(240,78,55,0.2)'  },
  confirmed: { color: '#ffffff', bg: 'rgba(255,255,255,0.08)', border: 'rgba(255,255,255,0.12)' },
  cancelled: { color: '#888888', bg: 'rgba(136,136,136,0.1)', border: 'rgba(136,136,136,0.18)' },
  completed: { color: '#aaaaaa', bg: 'rgba(170,170,170,0.08)', border: 'rgba(170,170,170,0.15)' },
  no_show:   { color: '#555555', bg: 'rgba(85,85,85,0.1)',    border: 'rgba(85,85,85,0.15)'   },
}

const roleConfig = {
  admin: {
    label: 'Admin',
    color: '#f04e37',
    bg: 'rgba(240,78,55,0.1)',
    border: 'rgba(240,78,55,0.2)',
  },
  restaurant: {
    label: 'Restaurant Owner',
    color: '#aaaaaa',
    bg: 'rgba(170,170,170,0.08)',
    border: 'rgba(170,170,170,0.18)',
  },
  user: {
    label: 'Customer',
    color: '#aaaaaa',
    bg: 'rgba(170,170,170,0.08)',
    border: 'rgba(170,170,170,0.18)',
  },
}

export default function ProfileScreen({ navigation }) {
  const [user, setUser]                               = useState(null)
  const [myReservations, setMyReservations]           = useState([])
  const [loadingReservations, setLoadingReservations] = useState(true)

  useEffect(() => {
    const loadUser = async () => {
      const u = await getUser()
      setUser(u)
      if (u) fetchMyReservations(u)
    }
    loadUser()
  }, [])

  const fetchMyReservations = async (currentUser) => {
    try {
      const endpoint = currentUser?.role === 'restaurant'
        ? '/reservations/restaurant'
        : '/reservations/user'
      const res = await api.get(endpoint)
      const list = res.data.reservations || []
      setMyReservations(list.slice(0, 3))
    } catch (err) {
      console.error('Reservations fetch error:', err)
    } finally {
      setLoadingReservations(false)
    }
  }

  const handleLogout = async () => {
    await removeAuth()
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return ''
    const date = new Date(dateStr)
    const dd   = String(date.getDate()).padStart(2, '0')
    const mm   = String(date.getMonth() + 1).padStart(2, '0')
    const yyyy = date.getFullYear()
    return `${dd}-${mm}-${yyyy}`
  }

  const getReservationTitle = (res) => {
    if (user?.role === 'restaurant') {
      return (
        res.user?.name ||
        res.customer?.name ||
        res.guestName ||
        res.guest_name ||
        res.userName ||
        res.bookedBy ||
        'Guest'
      )
    }
    return res.restaurant?.name || 'Restaurant'
  }

  const role     = roleConfig[user?.role] ?? roleConfig.user
  const initials = user?.name
    ? user.name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()
    : '?'

  return (
    <View style={s.root}>

      {/* ── Header ── */}
      <View style={s.header}>
        <Text style={s.headerEye}>Account</Text>
        <Text style={s.headerTitle}>Profile</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.body}>

        {/* ── Avatar card ── */}
        <View style={s.avatarCard}>
          <View style={s.avatar}>
            <Text style={s.avatarText}>{initials}</Text>
          </View>
          <Text style={s.name}>{user?.name}</Text>
          <Text style={s.email}>{user?.email}</Text>
          <View style={[s.roleBadge, { backgroundColor: role.bg, borderColor: role.border }]}>
            <Text style={[s.roleText, { color: role.color }]}>{role.label}</Text>
          </View>
        </View>

        {/* ── Info list ── */}
        <View style={s.infoList}>
          <View style={s.infoRow}>
            <Text style={s.infoLabel}>Phone</Text>
            <Text style={s.infoValue}>{user?.phone || 'Not provided'}</Text>
          </View>
          <View style={s.infoRowDivider} />
          <View style={s.infoRow}>
            <Text style={s.infoLabel}>Account Type</Text>
            <Text style={[s.infoValue, { textTransform: 'capitalize' }]}>{user?.role}</Text>
          </View>
        </View>

        {/* ── Recent reservations ── */}
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionLabel}>
              {user?.role === 'restaurant' ? 'Recent Bookings' : 'Recent Reservations'}
            </Text>
            {user?.role !== 'restaurant' && (
              <TouchableOpacity onPress={() => navigation.navigate('MyBookings')}>
                <Text style={s.viewAll}>View all</Text>
              </TouchableOpacity>
            )}
          </View>

          {loadingReservations ? (
            <ActivityIndicator color="#f04e37" style={{ padding: 20 }} />
          ) : myReservations.length === 0 ? (
            <View style={s.noData}>
              <Text style={s.noDataText}>No reservations yet</Text>
              {user?.role !== 'restaurant' && (
                <TouchableOpacity style={s.bookNowBtn} onPress={() => navigation.navigate('Home')}>
                  <Text style={s.bookNowBtnText}>Book a Table</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            myReservations.map(res => {
              const st = STATUS_COLOR[res.status] || STATUS_COLOR.pending
              return (
                <View key={res.id} style={s.resCard}>
                  <View style={s.resCardTop}>
                    <Text style={s.resName} numberOfLines={1}>
                      {getReservationTitle(res)}
                    </Text>
                    <View style={[s.resBadge, { backgroundColor: st.bg, borderColor: st.border }]}>
                      <Text style={[s.resBadgeText, { color: st.color }]}>
                        {res.status}
                      </Text>
                    </View>
                  </View>
                  <View style={s.resDetails}>
                    <Text style={s.resDetail}>{formatDate(res.date)}</Text>
                    <Text style={s.resDetailDot}>·</Text>
                    <Text style={s.resDetail}>{res.time}</Text>
                    <Text style={s.resDetailDot}>·</Text>
                    <Text style={s.resDetail}>{res.guests} guests</Text>
                  </View>
                </View>
              )
            })
          )}
        </View>

        {/* ── Logout ── */}
        <TouchableOpacity style={s.logoutBtn} onPress={handleLogout} activeOpacity={0.87}>
          <Text style={s.logoutText}>Sign Out</Text>
        </TouchableOpacity>

      </ScrollView>
    </View>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#1a1a1a' },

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

  body: { paddingHorizontal: 20, paddingTop: 24, paddingBottom: 48 },

  avatarCard: {
    backgroundColor: '#242424',
    borderRadius: 20,
    paddingVertical: 32,
    paddingHorizontal: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2e2e2e',
    marginBottom: 16,
    gap: 6,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: '#f04e37',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  avatarText:  { fontSize: 28, color: '#ffffff', fontWeight: '800', letterSpacing: -0.5 },
  name:        { fontSize: 22, fontWeight: '800', color: '#ffffff', letterSpacing: -0.3 },
  email:       { fontSize: 14, color: '#666666', marginBottom: 8 },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 99,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  roleText: { fontSize: 12, fontWeight: '700', letterSpacing: 0.2 },

  infoList: {
    backgroundColor: '#242424',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#2e2e2e',
    overflow: 'hidden',
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  infoRowDivider: { height: 1, backgroundColor: '#2e2e2e', marginHorizontal: 18 },
  infoLabel:      { fontSize: 14, color: '#666666' },
  infoValue:      { fontSize: 14, fontWeight: '600', color: '#ffffff' },

  section: {
    backgroundColor: '#242424',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#2e2e2e',
    padding: 16,
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#f04e37',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  viewAll: { fontSize: 12, color: '#666666', fontWeight: '600' },

  noData:        { alignItems: 'center', paddingVertical: 20, gap: 12 },
  noDataText:    { fontSize: 13, color: '#666666' },
  bookNowBtn: {
    backgroundColor: '#f04e37',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  bookNowBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 13 },

  resCard: {
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#333333',
  },
  resCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  resName:    { fontSize: 14, fontWeight: '700', color: '#ffffff', flex: 1, marginRight: 8 },
  resBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  resBadgeText: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.3 },
  resDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  resDetail:    { fontSize: 12, color: '#888888' },
  resDetailDot: { fontSize: 12, color: '#444444' },

  logoutBtn: {
    backgroundColor: '#242424',
    borderWidth: 1,
    borderColor: '#2e2e2e',
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 4,
  },
  logoutText: { fontSize: 15, fontWeight: '700', color: '#f04e37' },
})