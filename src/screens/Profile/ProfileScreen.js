import React, { useState, useEffect } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Platform, ActivityIndicator
} from 'react-native'
import { getUser, removeAuth } from '../../store/authStore'
import api from '../../services/api'

const STATUS_COLOR = {
  pending:   '#f59e0b',
  confirmed: '#10b981',
  cancelled: '#f43f5e',
  completed: '#3b82f6',
  no_show:   '#64748b',
}

const roleConfig = {
  admin: {
    label: 'Admin',
    icon: '◈',
    color: '#a855f7',
    bg: 'rgba(168,85,247,0.08)',
    border: 'rgba(168,85,247,0.18)',
  },
  restaurant: {
    label: 'Restaurant Owner',
    icon: '◉',
    color: '#3b82f6',
    bg: 'rgba(59,130,246,0.08)',
    border: 'rgba(59,130,246,0.18)',
  },
  user: {
    label: 'Customer',
    icon: '◎',
    color: '#10b981',
    bg: 'rgba(16,185,129,0.08)',
    border: 'rgba(16,185,129,0.18)',
  },
}

export default function ProfileScreen({ navigation }) {
  const [user, setUser]                         = useState(null)
  const [myReservations, setMyReservations]     = useState([])
  const [loadingReservations, setLoadingReservations] = useState(true)

  useEffect(() => {
    const loadUser = async () => {
      const u = await getUser()
      setUser(u)
      if (u) fetchMyReservations()
    }
    loadUser()
  }, [])

  const fetchMyReservations = async () => {
    try {
      const endpoint = (await getUser())?.role === 'restaurant'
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

  // ✅ Fixed: removed window.location.reload — removeAuth triggers onAuthChange which re-renders AppNavigator
  const handleLogout = async () => {
    await removeAuth()
  }

  const role = roleConfig[user?.role] ?? roleConfig.user
  const initials = user?.name
    ? user.name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()
    : '?'

  return (
    <View style={s.root}>
      <View style={s.header}>
        <Text style={s.headerEye}>Account</Text>
        <Text style={s.headerTitle}>Profile</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.body}>

        {/* Avatar card */}
        <View style={s.avatarCard}>
          <View style={s.avatar}>
            <Text style={s.avatarText}>{initials}</Text>
          </View>
          <Text style={s.name}>{user?.name}</Text>
          <Text style={s.email}>{user?.email}</Text>
          <View style={[s.roleBadge, { backgroundColor: role.bg, borderColor: role.border }]}>
            <Text style={[s.roleIcon, { color: role.color }]}>{role.icon}</Text>
            <Text style={[s.roleText, { color: role.color }]}>{role.label}</Text>
          </View>
        </View>

        {/* Info list */}
        <View style={s.infoList}>
          <View style={s.infoRow}>
            <Text style={s.infoIcon}>◎</Text>
            <Text style={s.infoLabel}>Phone</Text>
            <Text style={s.infoValue}>{user?.phone || 'Not provided'}</Text>
          </View>
          <View style={s.infoRowDivider} />
          <View style={s.infoRow}>
            <Text style={s.infoIcon}>◈</Text>
            <Text style={s.infoLabel}>Account Type</Text>
            <Text style={[s.infoValue, { textTransform: 'capitalize' }]}>{user?.role}</Text>
          </View>
        </View>

        {/* Recent reservations */}
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionTitle}>📅 Recent Reservations</Text>
            {user?.role !== 'restaurant' && (
              <TouchableOpacity onPress={() => navigation.navigate('MyBookings')}>
                <Text style={s.viewAll}>View All →</Text>
              </TouchableOpacity>
            )}
          </View>

          {loadingReservations ? (
            <ActivityIndicator color="#f43f5e" style={{ padding: 20 }} />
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
            myReservations.map(res => (
              <View key={res.id} style={s.resCard}>
                <View style={s.resCardTop}>
                  <Text style={s.resName} numberOfLines={1}>
                    {res.restaurant?.name || 'Restaurant'}
                  </Text>
                  <View style={[s.resBadge, { backgroundColor: `${STATUS_COLOR[res.status]}15` }]}>
                    <Text style={[s.resBadgeText, { color: STATUS_COLOR[res.status] }]}>
                      {res.status}
                    </Text>
                  </View>
                </View>
                <View style={s.resDetails}>
                  <Text style={s.resDetail}>📅 {res.date}</Text>
                  <Text style={s.resDetail}>⏰ {res.time}</Text>
                  <Text style={s.resDetail}>👥 {res.guests} guests</Text>
                </View>
              </View>
            ))
          )}
        </View>

        {/* Logout */}
        <TouchableOpacity style={s.logoutBtn} onPress={handleLogout} activeOpacity={0.87}>
          <Text style={s.logoutText}>Sign Out</Text>
        </TouchableOpacity>

      </ScrollView>
    </View>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f5f4f0' },

  header: {
    backgroundColor: '#f43f5e',
    paddingTop: Platform.OS === 'ios' ? 60 : 44,
    paddingBottom: 24, paddingHorizontal: 24,
  },
  headerEye: {
    fontSize: 11, fontWeight: '600', color: 'rgba(255,255,255,0.65)',
    letterSpacing: 0.3, textTransform: 'uppercase', marginBottom: 4,
  },
  headerTitle: { fontSize: 28, fontWeight: '800', color: '#fff', letterSpacing: -0.4 },

  body: { paddingHorizontal: 20, paddingTop: 24, paddingBottom: 48 },

  avatarCard: {
    backgroundColor: '#fff', borderRadius: 24,
    paddingVertical: 32, paddingHorizontal: 24,
    alignItems: 'center',
    borderWidth: 1, borderColor: '#eef0f4',
    shadowColor: '#64748b', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08, shadowRadius: 16, elevation: 4,
    marginBottom: 20, gap: 6,
  },
  avatar: {
    width: 84, height: 84, borderRadius: 26,
    backgroundColor: '#f43f5e',
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 8,
    shadowColor: '#f43f5e', shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28, shadowRadius: 14, elevation: 8,
  },
  avatarText: { fontSize: 30, color: '#fff', fontWeight: '800', letterSpacing: -0.5 },
  name: { fontSize: 22, fontWeight: '800', color: '#0f172a', letterSpacing: -0.3 },
  email: { fontSize: 14, color: '#94a3b8', marginBottom: 10 },
  roleBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    borderWidth: 1, borderRadius: 99,
    paddingHorizontal: 14, paddingVertical: 6,
  },
  roleIcon: { fontSize: 13, lineHeight: 17 },
  roleText: { fontSize: 12, fontWeight: '700', letterSpacing: 0.1 },

  infoList: {
    backgroundColor: '#fff', borderRadius: 18,
    borderWidth: 1, borderColor: '#eef0f4',
    overflow: 'hidden', marginBottom: 20,
    shadowColor: '#64748b', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
  },
  infoRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 18, paddingVertical: 16, gap: 12,
  },
  infoRowDivider: { height: 1, backgroundColor: '#f5f6f8', marginHorizontal: 18 },
  infoIcon: { fontSize: 15, color: '#f43f5e', width: 20, textAlign: 'center', lineHeight: 20 },
  infoLabel: { fontSize: 14, color: '#94a3b8', flex: 1 },
  infoValue: { fontSize: 14, fontWeight: '600', color: '#0f172a' },

  section: {
    backgroundColor: '#fff', borderRadius: 18,
    borderWidth: 1, borderColor: '#eef0f4',
    padding: 16, marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 12,
  },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  viewAll: { fontSize: 12, color: '#f43f5e', fontWeight: '600' },

  noData: { alignItems: 'center', paddingVertical: 20, gap: 12 },
  noDataText: { fontSize: 13, color: '#94a3b8' },
  bookNowBtn: {
    backgroundColor: '#f43f5e',
    paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10,
  },
  bookNowBtnText: { color: '#fff', fontWeight: '600', fontSize: 13 },

  resCard: {
    backgroundColor: '#f8f9fb', borderRadius: 12,
    padding: 12, marginBottom: 10,
    borderWidth: 1, borderColor: '#eef0f4',
  },
  resCardTop: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 8,
  },
  resName: { fontSize: 14, fontWeight: '700', color: '#0f172a', flex: 1, marginRight: 8 },
  resBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  resBadgeText: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase' },
  resDetails: { flexDirection: 'row', gap: 12, flexWrap: 'wrap' },
  resDetail: { fontSize: 12, color: '#64748b' },

  logoutBtn: {
    backgroundColor: 'rgba(244,63,94,0.08)',
    borderWidth: 1, borderColor: 'rgba(244,63,94,0.2)',
    borderRadius: 14, paddingVertical: 15, alignItems: 'center',
  },
  logoutText: { fontSize: 15, fontWeight: '700', color: '#f43f5e' },
})