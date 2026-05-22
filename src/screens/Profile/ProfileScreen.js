import React, { useState, useEffect, useRef } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Platform, ActivityIndicator,
  Modal, TextInput, Animated, Image,
  KeyboardAvoidingView,
} from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { getUser, removeAuth, saveAuth, getToken } from '../../store/authStore'
import api from '../../services/api'

/* ─── Palette ─────────────────────────────────────────────────────────── */
const BG     = '#000000'
const CARD   = '#0a0a0a'
const BORDER = '#181818'
const ACCENT = '#E8472A'
const TXT    = '#F0EDE8'
const SUB    = '#555'
const SUB2   = '#e1e0e0'
const MUTED  = '#c7c6c6'

const STATUS_COLOR = {
  pending:   { color: ACCENT,     border: 'rgba(232,71,42,0.3)'  },
  confirmed: { color: '#6fcf97',  border: 'rgba(111,207,151,0.3)' },
  cancelled: { color: '#555',     border: '#222'                  },
  completed: { color: '#666',     border: '#222'                  },
  no_show:   { color: '#444',     border: '#1e1e1e'               },
}

const roleConfig = {
  admin:      { label: 'Admin'            },
  restaurant: { label: 'Restaurant Owner' },
  user:       { label: 'Diner'            },
}

const AVATAR_KEY = 'profile_avatar_uri'

/* ─── Edit Modal ─────────────────────────────────────────────────────── */
function EditModal({ visible, user, onClose, onSave }) {
  const [name,  setName]  = useState(user?.name  || '')
  const [phone, setPhone] = useState(user?.phone || '')
  const [saving, setSaving] = useState(false)

  const slideAnim = useRef(new Animated.Value(60)).current
  const fadeAnim  = useRef(new Animated.Value(0)).current

  useEffect(() => {
    if (visible) {
      setName(user?.name || '')
      setPhone(user?.phone || '')
      Animated.parallel([
        Animated.timing(fadeAnim,  { toValue: 1, duration: 220, useNativeDriver: true }),
        Animated.spring(slideAnim, { toValue: 0, useNativeDriver: true, tension: 90, friction: 11 }),
      ]).start()
    } else {
      fadeAnim.setValue(0)
      slideAnim.setValue(60)
    }
  }, [visible])

  const handleSave = async () => {
    if (!name.trim()) return
    try {
      setSaving(true)
      const res = await api.patch('/auth/profile', { name: name.trim(), phone: phone.trim() })
      const updatedUser = res.data.user || { ...user, name: name.trim(), phone: phone.trim() }
      const token = await getToken()
      await saveAuth(token, updatedUser)
      onSave(updatedUser)
    } catch {
      // fallback: update locally
      const updated = { ...user, name: name.trim(), phone: phone.trim() }
      const token = await getToken()
      await saveAuth(token, updated)
      onSave(updated)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal transparent visible={visible} animationType="none" statusBarTranslucent>
      <Animated.View style={[em.backdrop, { opacity: fadeAnim }]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ width: '100%' }}
        >
          <Animated.View style={[em.sheet, { transform: [{ translateY: slideAnim }] }]}>

            {/* Handle */}
            <View style={em.handle} />

            <Text style={em.title}>edit profile</Text>

            <View style={em.fieldGroup}>
              <View style={em.field}>
                <Text style={em.fieldLabel}>name</Text>
                <TextInput
                  style={em.input}
                  value={name}
                  onChangeText={setName}
                  placeholderTextColor={SUB}
                  placeholder="your name"
                  selectionColor={ACCENT}
                  autoCapitalize="words"
                />
              </View>
              <View style={em.divider} />
              <View style={em.field}>
                <Text style={em.fieldLabel}>phone</Text>
                <TextInput
                  style={em.input}
                  value={phone}
                  onChangeText={setPhone}
                  placeholderTextColor={SUB}
                  placeholder="your phone"
                  selectionColor={ACCENT}
                  keyboardType="phone-pad"
                />
              </View>
            </View>

            <View style={em.actions}>
              <TouchableOpacity style={em.cancelBtn} onPress={onClose} activeOpacity={0.8}>
                <Text style={em.cancelTxt}>cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={em.saveBtn} onPress={handleSave} disabled={saving} activeOpacity={0.85}>
                {saving
                  ? <ActivityIndicator color={BG} size="small" />
                  : <Text style={em.saveTxt}>save</Text>
                }
              </TouchableOpacity>
            </View>

          </Animated.View>
        </KeyboardAvoidingView>
      </Animated.View>
    </Modal>
  )
}

/* ─── Main Screen ─────────────────────────────────────────────────────── */
export default function ProfileScreen({ navigation }) {
  const [user, setUser]                               = useState(null)
  const [myReservations, setMyReservations]           = useState([])
  const [loadingReservations, setLoadingReservations] = useState(true)
  const [editVisible, setEditVisible]                 = useState(false)
  const [avatarUri, setAvatarUri]                     = useState(null)

  useEffect(() => {
    const loadUser = async () => {
      const u = await getUser()
      setUser(u)
      if (u) fetchMyReservations(u)
      // Load locally saved avatar
      try {
        const saved = await AsyncStorage.getItem(AVATAR_KEY)
        if (saved) setAvatarUri(saved)
      } catch {}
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
    } catch {}
    finally { setLoadingReservations(false) }
  }

  const handleLogout = async () => { await removeAuth() }

  const handlePickImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (!perm.granted) return
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    })
    if (!result.canceled && result.assets?.[0]?.uri) {
      const uri = result.assets[0].uri
      setAvatarUri(uri)
      await AsyncStorage.setItem(AVATAR_KEY, uri)
    }
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return ''
    const d  = new Date(dateStr)
    const dd = String(d.getDate()).padStart(2, '0')
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    return `${dd}-${mm}-${d.getFullYear()}`
  }

  const getReservationTitle = (res) => {
    if (user?.role === 'restaurant') {
      return res.user?.name || res.customer?.name || res.guestName || 'Guest'
    }
    return res.restaurant?.name || 'Restaurant'
  }

  const role     = roleConfig[user?.role] ?? roleConfig.user
  const initials = user?.name
    ? user.name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()
    : '?'

  return (
    <View style={s.root}>

      <EditModal
        visible={editVisible}
        user={user}
        onClose={() => setEditVisible(false)}
        onSave={(updated) => { setUser(updated); setEditVisible(false) }}
      />

      {/* ── Header ── */}
      <View style={s.header}>
        <Text style={s.headerLabel}>profile</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.body}>

        {/* ── Avatar + Info ── */}
        <View style={s.profileRow}>

          {/* Avatar — tappable */}
          <TouchableOpacity onPress={handlePickImage} activeOpacity={0.85} style={s.avatarWrap}>
            {avatarUri ? (
              <Image source={{ uri: avatarUri }} style={s.avatarImg} />
            ) : (
              <View style={s.avatarPlaceholder}>
                <Text style={s.avatarText}>{initials}</Text>
              </View>
            )}
            <View style={s.avatarEditDot}>
              <Text style={s.avatarEditDotTxt}>+</Text>
            </View>
          </TouchableOpacity>

          <View style={s.profileInfo}>
            <Text style={s.name} numberOfLines={1}>{user?.name}</Text>
            <Text style={s.email} numberOfLines={1}>{user?.email}</Text>
            <Text style={s.roleLabel}>{role.label}</Text>
          </View>

          {/* Edit button */}
          <TouchableOpacity style={s.editBtn} onPress={() => setEditVisible(true)} activeOpacity={0.8}>
            <Text style={s.editBtnTxt}>edit</Text>
          </TouchableOpacity>

        </View>

        {/* ── Divider ── */}
        <View style={s.divider} />

        {/* ── Info rows ── */}
        <View style={s.infoBlock}>
          <Row label="phone" value={user?.phone || '—'} />
          <Row label="account" value={role.label} />
        </View>

        <View style={s.divider} />

        {/* ── Recent reservations ── */}
        <View style={s.section}>
          <View style={s.sectionTop}>
            <Text style={s.sectionLabel}>
              {user?.role === 'restaurant' ? 'recent bookings' : 'recent reservations'}
            </Text>
            {user?.role !== 'restaurant' && (
              <TouchableOpacity onPress={() => navigation.navigate('MyBookings')}>
                <Text style={s.viewAll}>see all</Text>
              </TouchableOpacity>
            )}
          </View>

          {loadingReservations ? (
            <ActivityIndicator color={ACCENT} style={{ paddingVertical: 20 }} size="small" />
          ) : myReservations.length === 0 ? (
            <View style={s.emptyBox}>
              <Text style={s.emptyTxt}>no reservations yet</Text>
              {user?.role !== 'restaurant' && (
                <TouchableOpacity onPress={() => navigation.navigate('Home')} style={s.exploreBtn}>
                  <Text style={s.exploreBtnTxt}>explore restaurants</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            myReservations.map((res, i) => {
              const st = STATUS_COLOR[res.status] || STATUS_COLOR.pending
              return (
                <View key={res.id}>
                  {i > 0 && <View style={s.resDivider} />}
                  <View style={s.resRow}>
                    <View style={s.resMain}>
                      <Text style={s.resName} numberOfLines={1}>{getReservationTitle(res)}</Text>
                      <Text style={s.resMeta}>
                        {formatDate(res.date)}  ·  {res.time}  ·  {res.guests} guests
                      </Text>
                    </View>
                    <View style={[s.statusDot, { borderColor: st.border }]}>
                      <Text style={[s.statusTxt, { color: st.color }]}>{res.status}</Text>
                    </View>
                  </View>
                </View>
              )
            })
          )}
        </View>

        <View style={s.divider} />

        {/* ── Logout ── */}
        <TouchableOpacity style={s.logoutBtn} onPress={handleLogout} activeOpacity={0.8}>
          <Text style={s.logoutTxt}>sign out</Text>
        </TouchableOpacity>

      </ScrollView>
    </View>
  )
}

function Row({ label, value }) {
  return (
    <View style={s.infoRow}>
      <Text style={s.infoLabel}>{label}</Text>
      <Text style={s.infoValue}>{value}</Text>
    </View>
  )
}

/* ─── Styles ──────────────────────────────────────────────────────────── */
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },

  header: {
    paddingTop: Platform.OS === 'ios' ? 60 : 44,
    paddingBottom: 20,
    paddingHorizontal: 24,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  headerLabel: {
    fontSize: 11, color: SUB,
    letterSpacing: 3, textTransform: 'uppercase',
  },

  body: { paddingBottom: 60 },

  /* Profile row */
  profileRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 24, paddingVertical: 28, gap: 16,
  },
  avatarWrap: { position: 'relative' },
  avatarImg: {
    width: 64, height: 64, borderRadius: 20,
    borderWidth: 1, borderColor: BORDER,
  },
  avatarPlaceholder: {
    width: 64, height: 64, borderRadius: 20,
    backgroundColor: CARD,
    borderWidth: 1, borderColor: BORDER,
    justifyContent: 'center', alignItems: 'center',
  },
  avatarText: { fontSize: 22, fontWeight: '300', color: TXT, letterSpacing: 1 },
  avatarEditDot: {
    position: 'absolute', bottom: -2, right: -2,
    width: 20, height: 20, borderRadius: 10,
    backgroundColor: ACCENT,
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 2, borderColor: BG,
  },
  avatarEditDotTxt: { fontSize: 12, color: '#fff', fontWeight: '700', lineHeight: 14 },

  profileInfo: { flex: 1, gap: 3 },
  name:        { fontSize: 18, fontWeight: '300', color: TXT, letterSpacing: -0.3 },
  email:       { fontSize: 12, color: SUB },
  roleLabel:   { fontSize: 10, color: SUB2, letterSpacing: 1.5, textTransform: 'uppercase', marginTop: 2 },

  editBtn: {
    paddingHorizontal: 14, paddingVertical: 7,
    borderWidth: 1, borderColor: BORDER, borderRadius: 8,
  },
  editBtnTxt: { fontSize: 11, color: SUB, letterSpacing: 0.5 },

  divider: { height: 1, backgroundColor: BORDER },

  /* Info block */
  infoBlock: { paddingHorizontal: 24 },
  infoRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 16,
  },
  infoLabel: { fontSize: 11, color: SUB2, letterSpacing: 0.5 },
  infoValue: { fontSize: 13, fontWeight: '400', color: TXT },

  /* Section */
  section: { paddingHorizontal: 24, paddingVertical: 24 },
  sectionTop: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: 20,
  },
  sectionLabel: { fontSize: 9, color: SUB2, letterSpacing: 2.5, textTransform: 'uppercase' },
  viewAll:      { fontSize: 11, color: SUB, letterSpacing: 0.5 },

  emptyBox:    { paddingVertical: 16, gap: 14 },
  emptyTxt:    { fontSize: 12, color: SUB2 },
  exploreBtn:  { alignSelf: 'flex-start' },
  exploreBtnTxt: { fontSize: 12, color: ACCENT, letterSpacing: 0.3 },

  resRow: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', paddingVertical: 14,
  },
  resDivider: { height: 1, backgroundColor: BORDER },
  resMain:    { flex: 1, gap: 4, marginRight: 12 },
  resName:    { fontSize: 14, fontWeight: '300', color: TXT },
  resMeta:    { fontSize: 11, color: SUB, letterSpacing: 0.2 },

  statusDot: {
    borderWidth: 1, borderRadius: 6,
    paddingHorizontal: 8, paddingVertical: 4,
  },
  statusTxt: { fontSize: 9, fontWeight: '600', letterSpacing: 0.8, textTransform: 'uppercase' },

  /* Logout */
  logoutBtn: {
    marginHorizontal: 24, marginTop: 12,
    paddingVertical: 14, alignItems: 'center',
    borderWidth: 1, borderColor: ACCENT, borderRadius: 10,
  },
  logoutTxt: { fontSize: 12, color: ACCENT, letterSpacing: 1 },
})

/* ─── Edit Modal Styles ───────────────────────────────────────────────── */
const em = StyleSheet.create({
  backdrop: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.88)',
    justifyContent: 'flex-end', alignItems: 'center',
  },
  sheet: {
    width: '100%', backgroundColor: '#080808',
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 28, paddingBottom: Platform.OS === 'ios' ? 48 : 28,
    borderTopWidth: 1, borderColor: BORDER, gap: 20,
  },
  handle: {
    width: 36, height: 3, borderRadius: 2,
    backgroundColor: MUTED, alignSelf: 'center', marginBottom: 4,
  },
  title: {
    fontSize: 18, fontWeight: '200', color: TXT,
    letterSpacing: 1,
  },

  fieldGroup: {
    borderWidth: 1, borderColor: BORDER, borderRadius: 12,
    overflow: 'hidden', backgroundColor: CARD,
  },
  field: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 14, gap: 12,
  },
  divider: { height: 1, backgroundColor: BORDER },
  fieldLabel: { fontSize: 10, color: SUB2, letterSpacing: 1.5, textTransform: 'uppercase', width: 48 },
  input: {
    flex: 1, fontSize: 15, fontWeight: '300',
    color: TXT, paddingVertical: 0,
  },

  actions: { flexDirection: 'row', gap: 10 },
  cancelBtn: {
    flex: 1, paddingVertical: 13, alignItems: 'center',
    borderWidth: 1, borderColor: BORDER, borderRadius: 10,
  },
  cancelTxt: { fontSize: 12, color: SUB, letterSpacing: 0.5 },
  saveBtn: {
    flex: 1, paddingVertical: 13, alignItems: 'center',
    backgroundColor: ACCENT, borderRadius: 10,
  },
  saveTxt: { fontSize: 12, color: BG, fontWeight: '600', letterSpacing: 0.5 },
})