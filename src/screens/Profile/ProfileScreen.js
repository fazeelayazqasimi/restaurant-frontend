import React, { useState, useEffect, useRef, useCallback } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Platform, ActivityIndicator,
  Modal, TextInput, Animated, Image,
  KeyboardAvoidingView, Linking,
} from 'react-native'
import DateTimePicker from '@react-native-community/datetimepicker'
import * as ImagePicker from 'expo-image-picker'
import * as FileSystem from 'expo-file-system'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { getUser, removeAuth, saveAuth, getToken } from '../../store/authStore'
import api from '../../services/api'
import { Feather as Icon } from '@expo/vector-icons'
import { useFocusEffect } from '@react-navigation/native'

/* ─── Palette ─────────────────────────────────────────────────────────── */
const BG     = '#000000'
const BORDER = '#1a1a1a'
const ACCENT = '#E8472A'
const TXT    = '#F0EDE8'
const SUB    = '#555'
const SUB1   = '#fff'
const SUB2   = '#e1e0e0'
const MUTED  = '#333'

const STATUS_COLOR = {
  pending:   { color: ACCENT,     border: 'rgba(232,71,42,0.3)'   },
  confirmed: { color: '#6fcf97',  border: 'rgba(111,207,151,0.3)' },
  cancelled: { color: '#555',     border: '#222'                   },
  completed: { color: '#666',     border: '#222'                   },
  no_show:   { color: '#444',     border: '#1e1e1e'                },
}

const roleConfig = {
  admin:      { label: 'Admin'            },
  restaurant: { label: 'Restaurant Owner' },
  user:       { label: 'Diner'            },
}

/* ─── User-specific AsyncStorage keys ───────────────────────────────── */
const getUserKeys = (userId) => ({
  DOB_KEY:    `profile_dob_${userId}`,
  AVATAR_KEY: `avatar_${userId}`,
  KEY_FAVS:   `user_favourites_${userId}`,
  KEY_LISTS:  `user_restaurant_lists_${userId}`,
})

/* ─── Thumbnail helper ────────────────────────────────────────────────── */
const THUMB_IMGS = [
  'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600&q=80',
  'https://images.unsplash.com/photo-1544148103-0773bf10d330?w=600&q=80',
  'https://images.unsplash.com/photo-1592417817098-8fd3d9eb14a5?w=600&q=80',
  'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=600&q=80',
  'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=600&q=80',
  'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=600&q=80',
]
function getThumb(id) {
  return THUMB_IMGS[parseInt(id, 10) % THUMB_IMGS.length]
    || 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&q=80'
}

/* ─── Contact items ───────────────────────────────────────────────────── */
const SUPPORT_ITEMS = [
  {
    id: 'phone',
    label: 'Phone',
    value: '+92 304 350 6644',
    icon: 'phone',
    onPress: () => Linking.openURL('tel:+923043506644'),
  },
  {
    id: 'email',
    label: 'Email',
    value: 'info@whereismytable.com',
    icon: 'mail',
    onPress: () => Linking.openURL('mailto:info@whereismytable.com'),
  },
  {
    id: 'instagram',
    label: 'Instagram',
    value: '@mytable_pk',
    icon: 'instagram',
    onPress: () => Linking.openURL('https://instagram.com/mytable_pk'),
  },
  {
    id: 'website',
    label: 'Website',
    value: 'whereismytable.com',
    icon: 'globe',
    onPress: () => Linking.openURL('https://whereismytable.com'),
  },
]

/* ═══════════════════════════════════════════════════════════════════════
   AvatarPicker — self-contained, per-user avatar component
   ═══════════════════════════════════════════════════════════════════════ */
function AvatarPicker({ userId, name, size = 80 }) {
  const [avatarUri, setAvatarUri] = useState(null)

  useEffect(() => {
    if (!userId) return
    loadAvatar()
  }, [userId])

  const storageKey = `avatar_${userId}`

  const loadAvatar = async () => {
    try {
      const saved = await AsyncStorage.getItem(storageKey)
      if (!saved) return setAvatarUri(null)
      const info = await FileSystem.getInfoAsync(saved)
      setAvatarUri(info.exists ? saved : null)
    } catch {
      setAvatarUri(null)
    }
  }

  const handlePick = async () => {
    try {
      /* 1. Permission */
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync()
      if (!perm.granted) return

      /* 2. Pick */
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      })
      if (result.canceled || !result.assets?.[0]?.uri) return

      /* 3. Delete old file */
      try {
        const old = await AsyncStorage.getItem(storageKey)
        if (old) {
          const oldInfo = await FileSystem.getInfoAsync(old)
          if (oldInfo.exists) await FileSystem.deleteAsync(old, { idempotent: true })
        }
      } catch {}

      /* 4. Ensure avatars/ dir exists */
      const dir = `${FileSystem.documentDirectory}avatars/`
      const dirInfo = await FileSystem.getInfoAsync(dir)
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(dir, { intermediates: true })
      }

      /* 5. Copy to permanent path */
      const dest = `${dir}avatar_${userId}.jpg`
      await FileSystem.copyAsync({ from: result.assets[0].uri, to: dest })

      /* 6. Verify */
      const verify = await FileSystem.getInfoAsync(dest)
      if (!verify.exists) return

      /* 7. Save & show */
      await AsyncStorage.setItem(storageKey, dest)
      setAvatarUri(dest)
    } catch (err) {
      console.log('AvatarPicker error:', err)
    }
  }

  const initials = name
    ? name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()
    : '?'

  const r = size / 2

  return (
    <TouchableOpacity onPress={handlePick} activeOpacity={0.85} style={{ position: 'relative', width: size, height: size }}>
      {avatarUri ? (
        <Image
          source={{ uri: avatarUri }}
          style={{ width: size, height: size, borderRadius: r, borderWidth: 1, borderColor: BORDER }}
        />
      ) : (
        <View style={[av.placeholder, { width: size, height: size, borderRadius: r }]}>
          <Text style={[av.initials, { fontSize: size * 0.32 }]}>{initials}</Text>
        </View>
      )}
      <View style={av.editDot}>
        <Text style={av.editDotTxt}>+</Text>
      </View>
    </TouchableOpacity>
  )
}

const av = StyleSheet.create({
  placeholder: { backgroundColor: '#111', borderWidth: 1, borderColor: BORDER, justifyContent: 'center', alignItems: 'center' },
  initials:    { fontWeight: '300', color: TXT, letterSpacing: 1 },
  editDot:     { position: 'absolute', bottom: 0, right: 0, width: 22, height: 22, borderRadius: 11, backgroundColor: ACCENT, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: BG },
  editDotTxt:  { color: '#fff', fontSize: 16, lineHeight: 20, fontWeight: '400' },
})

/* ═══════════════════════════════════════════════════════════════════════
   DOB Picker Modal
   ═══════════════════════════════════════════════════════════════════════ */
function DobPickerModal({ visible, currentDob, onClose, onConfirm }) {
  const parseStored = (str) => {
    if (!str) return new Date(1995, 0, 1)
    const parts = str.split('-')
    if (parts.length === 3) {
      const [dd, mm, yyyy] = parts
      const d = new Date(parseInt(yyyy), parseInt(mm) - 1, parseInt(dd))
      if (!isNaN(d)) return d
    }
    return new Date(1995, 0, 1)
  }

  const [pickerDate, setPickerDate] = useState(parseStored(currentDob))

  useEffect(() => {
    if (visible) setPickerDate(parseStored(currentDob))
  }, [visible, currentDob])

  const formatDisplay = (date) => {
    const dd   = String(date.getDate()).padStart(2, '0')
    const mm   = String(date.getMonth() + 1).padStart(2, '0')
    const yyyy = date.getFullYear()
    return `${dd}-${mm}-${yyyy}`
  }

  if (Platform.OS === 'android') {
    if (!visible) return null
    return (
      <DateTimePicker
        value={pickerDate}
        mode="date"
        display="default"
        maximumDate={new Date()}
        onChange={(event, date) => {
          if (event.type === 'dismissed') { onClose(); return }
          if (date) { onConfirm(formatDisplay(date)) }
        }}
        themeVariant="dark"
      />
    )
  }

  return (
    <Modal transparent visible={visible} animationType="slide" statusBarTranslucent>
      <View style={dp.backdrop}>
        <View style={dp.sheet}>
          <View style={dp.sheetHeader}>
            <TouchableOpacity onPress={onClose} style={dp.sheetHeaderBtn}>
              <Text style={dp.cancelTxt}>Cancel</Text>
            </TouchableOpacity>
            <Text style={dp.sheetTitle}>Date of Birth</Text>
            <TouchableOpacity onPress={() => onConfirm(formatDisplay(pickerDate))} style={dp.sheetHeaderBtn}>
              <Text style={dp.doneTxt}>Done</Text>
            </TouchableOpacity>
          </View>
          <DateTimePicker
            value={pickerDate}
            mode="date"
            display="spinner"
            maximumDate={new Date()}
            onChange={(_, date) => { if (date) setPickerDate(date) }}
            themeVariant="dark"
            style={dp.picker}
          />
        </View>
      </View>
    </Modal>
  )
}

const dp = StyleSheet.create({
  backdrop:       { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet:          { backgroundColor: '#1c1c1e', borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingBottom: Platform.OS === 'ios' ? 34 : 0 },
  sheetHeader:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#2c2c2e' },
  sheetTitle:     { fontSize: 15, fontWeight: '600', color: TXT },
  sheetHeaderBtn: { paddingHorizontal: 4, paddingVertical: 2 },
  cancelTxt:      { fontSize: 15, color: SUB },
  doneTxt:        { fontSize: 15, color: ACCENT, fontWeight: '600' },
  picker:         { height: 200 },
})

/* ═══════════════════════════════════════════════════════════════════════
   Edit Modal
   ═══════════════════════════════════════════════════════════════════════ */
function EditModal({ visible, user, dob, userId, onClose, onSave }) {
  const [name,             setName]             = useState(user?.name  || '')
  const [phone,            setPhone]            = useState(user?.phone || '')
  const [email,            setEmail]            = useState(user?.email || '')
  const [dobVal,           setDobVal]           = useState(dob || '')
  const [dobPickerVisible, setDobPickerVisible] = useState(false)
  const [saving,           setSaving]           = useState(false)

  const slideAnim = useRef(new Animated.Value(60)).current
  const fadeAnim  = useRef(new Animated.Value(0)).current

  useEffect(() => {
    if (visible) {
      setName(user?.name  || '')
      setPhone(user?.phone || '')
      setEmail(user?.email || '')
      setDobVal(dob || '')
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
      const { DOB_KEY } = getUserKeys(userId)
      if (dobVal.trim()) {
        await AsyncStorage.setItem(DOB_KEY, dobVal.trim())
      } else {
        await AsyncStorage.removeItem(DOB_KEY)
      }
      const updatedFields = { name: name.trim(), phone: phone.trim(), email: email.trim() }
      let updatedUser = { ...user, ...updatedFields }
      try {
        const res = await api.patch('/auth/profile', updatedFields)
        if (res.data?.user) updatedUser = res.data.user
      } catch (apiErr) {
        console.log('Profile API patch failed, using local update:', apiErr?.message)
      }
      try {
        const token = await getToken()
        if (token) await saveAuth(token, updatedUser)
      } catch (storeErr) {
        console.log('saveAuth failed:', storeErr?.message)
      }
      onSave(updatedUser, dobVal.trim())
    } catch (err) {
      console.log('handleSave error:', err?.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <Modal transparent visible={visible} animationType="none" statusBarTranslucent>
        <Animated.View style={[em.backdrop, { opacity: fadeAnim }]}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ width: '100%' }}>
            <Animated.View style={[em.sheet, { transform: [{ translateY: slideAnim }] }]}>
              <View style={em.handle} />
              <Text style={em.title}>Edit Profile</Text>
              <View style={em.fieldGroup}>
                <FieldRow label="Name"  value={name}  onChange={setName}  placeholder="Your Name"  autoCapitalize="words" />
                <View style={em.divider} />
                <FieldRow label="Email" value={email} onChange={setEmail} placeholder="Your Email" keyboardType="email-address" autoCapitalize="none" />
                <View style={em.divider} />
                <FieldRow label="Phone" value={phone} onChange={setPhone} placeholder="Your Phone" keyboardType="phone-pad" />
                <View style={em.divider} />
                <TouchableOpacity style={em.field} onPress={() => setDobPickerVisible(true)} activeOpacity={0.7}>
                  <Text style={em.fieldLabel}>DOB</Text>
                  <View style={em.dobRow}>
                    <Text style={[em.dobValue, !dobVal && em.dobPlaceholder]}>{dobVal || 'Select date'}</Text>
                    <Icon name="calendar" size={15} color={ACCENT} />
                  </View>
                </TouchableOpacity>
              </View>
              <View style={em.actions}>
                <TouchableOpacity style={em.cancelBtn} onPress={onClose} activeOpacity={0.8}>
                  <Text style={em.cancelTxt}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={em.saveBtn} onPress={handleSave} disabled={saving} activeOpacity={0.85}>
                  {saving ? <ActivityIndicator color={BG} size="small" /> : <Text style={em.saveTxt}>Save</Text>}
                </TouchableOpacity>
              </View>
            </Animated.View>
          </KeyboardAvoidingView>
        </Animated.View>
      </Modal>
      <DobPickerModal
        visible={dobPickerVisible}
        currentDob={dobVal}
        onClose={() => setDobPickerVisible(false)}
        onConfirm={(formatted) => { setDobVal(formatted); setDobPickerVisible(false) }}
      />
    </>
  )
}

function FieldRow({ label, value, onChange, placeholder, keyboardType = 'default', autoCapitalize = 'sentences' }) {
  return (
    <View style={em.field}>
      <Text style={em.fieldLabel}>{label}</Text>
      <TextInput
        style={em.input}
        value={value}
        onChangeText={onChange}
        placeholderTextColor={SUB}
        placeholder={placeholder}
        selectionColor={ACCENT}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
      />
    </View>
  )
}

/* ═══════════════════════════════════════════════════════════════════════
   List Detail Modal
   ═══════════════════════════════════════════════════════════════════════ */
function ListDetailModal({ visible, list, restaurants, onClose, onRemove, navigation }) {
  if (!list) return null
  const items = list.restaurantIds
    .map(id => restaurants.find(r => r.id?.toString() === id))
    .filter(Boolean)

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={ldm.overlay}>
        <View style={ldm.sheet}>
          <View style={ldm.handle} />
          <View style={ldm.headerRow}>
            <Text style={ldm.title} numberOfLines={1}>{list.name}</Text>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Icon name="x" size={18} color={SUB} />
            </TouchableOpacity>
          </View>
          <Text style={ldm.sub}>{items.length} Place{items.length !== 1 ? 's' : ''}</Text>

          {items.length === 0 ? (
            <View style={ldm.emptyWrap}>
              <Icon name="bookmark" size={32} color={SUB} />
              <Text style={ldm.emptyTxt}>No restaurants in this list yet.</Text>
            </View>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 400 }}>
              {items.map((r, i) => (
                <View key={r.id}>
                  {i > 0 && <View style={ldm.divider} />}
                  <TouchableOpacity
                    style={ldm.row}
                    activeOpacity={0.8}
                    onPress={() => {
                      onClose()
                      navigation.navigate('Reservation', { restaurant: r })
                    }}
                  >
                    <Image source={{ uri: getThumb(r.id) }} style={ldm.img} />
                    <View style={ldm.info}>
                      <Text style={ldm.name} numberOfLines={1}>{r.name}</Text>
                      <Text style={ldm.loc} numberOfLines={1}>{r.location}</Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => onRemove(list.id, r.id?.toString())}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      style={ldm.removeBtn}
                    >
                      <Icon name="x" size={14} color={SUB} />
                    </TouchableOpacity>
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
          )}

          <TouchableOpacity style={ldm.doneBtn} onPress={onClose} activeOpacity={0.8}>
            <Text style={ldm.doneTxt}>Done</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  )
}

const ldm = StyleSheet.create({
  overlay:   { flex: 1, backgroundColor: 'rgba(0,0,0,0.82)', justifyContent: 'flex-end' },
  sheet:     { backgroundColor: '#0d0d0d', borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingBottom: Platform.OS === 'ios' ? 34 : 20, paddingHorizontal: 20, paddingTop: 14, borderWidth: 1, borderColor: '#272727', borderBottomWidth: 0 },
  handle:    { width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.2)', alignSelf: 'center', marginBottom: 18 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  title:     { fontSize: 20, fontWeight: '800', color: TXT, letterSpacing: -0.3, flex: 1, marginRight: 12 },
  sub:       { fontSize: 12, color: SUB, marginBottom: 16 },
  divider:   { height: 1, backgroundColor: BORDER },
  emptyWrap: { paddingVertical: 36, alignItems: 'center', gap: 10 },
  emptyTxt:  { fontSize: 14, color: SUB },
  row:       { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 12 },
  img:       { width: 50, height: 50, borderRadius: 10, backgroundColor: '#1a1a1a' },
  info:      { flex: 1 },
  name:      { fontSize: 15, fontWeight: '700', color: TXT },
  loc:       { fontSize: 12, color: SUB, marginTop: 3 },
  removeBtn: { padding: 6 },
  doneBtn:   { marginTop: 14, backgroundColor: '#141414', borderRadius: 14, paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: BORDER },
  doneTxt:   { fontSize: 14, fontWeight: '700', color: SUB },
})

/* ═══════════════════════════════════════════════════════════════════════
   Main ProfileScreen
   ═══════════════════════════════════════════════════════════════════════ */
export default function ProfileScreen({ navigation }) {
  const [user,                setUser]                = useState(null)
  const [myReservations,      setMyReservations]      = useState([])
  const [confirmedCount,      setConfirmedCount]      = useState(0)
  const [loadingReservations, setLoadingReservations] = useState(true)
  const [editVisible,         setEditVisible]         = useState(false)
  const [dob,                 setDob]                 = useState('')

  const [favourites,     setFavourites]     = useState([])
  const [allRestaurants, setAllRestaurants] = useState([])
  const [lists,          setLists]          = useState([])

  const [selectedList,      setSelectedList]      = useState(null)
  const [listDetailVisible, setListDetailVisible] = useState(false)

  useFocusEffect(
    useCallback(() => {
      loadProfileData()
    }, [])
  )

  const loadProfileData = async () => {
    const u = await getUser()
    setUser(u)
    if (!u?.id) return

    const { DOB_KEY, KEY_FAVS, KEY_LISTS } = getUserKeys(u.id)

    // Load DOB
    try {
      const savedDob = await AsyncStorage.getItem(DOB_KEY)
      setDob(savedDob || '')
    } catch {}

    // Load Favourites & Lists
    try {
      const [favsRaw, listsRaw] = await Promise.all([
        AsyncStorage.getItem(KEY_FAVS),
        AsyncStorage.getItem(KEY_LISTS),
      ])
      setFavourites(favsRaw  ? JSON.parse(favsRaw)  : [])
      setLists(listsRaw ? JSON.parse(listsRaw) : [])
    } catch {}

    // Fetch restaurants
    try {
      const res = await api.get('/restaurants')
      setAllRestaurants(res.data.restaurants || [])
    } catch {}

    // Fetch reservations
    fetchMyReservations(u)
  }

  const fetchMyReservations = async (currentUser) => {
    try {
      if (currentUser?.role === 'restaurant') {
        let restaurantId = null
        try {
          const rRes = await api.get('/restaurants/my/restaurants')
          const restaurants = rRes.data.restaurants
          if (restaurants && restaurants.length > 0) restaurantId = restaurants[0].id
        } catch {}
        if (restaurantId) {
          const res = await api.get(`/reservations/restaurant/${restaurantId}`)
          const allBookings = res.data.reservations || []
          const activeCount = allBookings.filter(r => r.status === 'confirmed' || r.status === 'completed').length
          setConfirmedCount(activeCount)
          setMyReservations(allBookings.slice(0, 3))
        }
      } else {
        const res = await api.get('/reservations/user')
        const list = res.data.reservations || []
        setMyReservations(list.slice(0, 3))
        const activeCount = list.filter(r => r.status === 'confirmed' || r.status === 'completed').length
        setConfirmedCount(activeCount)
      }
    } catch {}
    finally { setLoadingReservations(false) }
  }

  const handleLogout = async () => { await removeAuth() }

  const formatDate = (dateStr) => {
    if (!dateStr) return ''
    const d  = new Date(dateStr)
    const dd = String(d.getDate()).padStart(2, '0')
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    return `${dd}-${mm}-${d.getFullYear()}`
  }

  const getReservationTitle = (res) => {
    if (user?.role === 'restaurant') return res.user?.name || res.customer?.name || res.guestName || 'Guest'
    return res.restaurant?.name || 'Restaurant'
  }

  const handleRemoveFromList = async (listId, restaurantId) => {
    const updated = lists.map(l => {
      if (l.id !== listId) return l
      return { ...l, restaurantIds: l.restaurantIds.filter(id => id !== restaurantId) }
    })
    setLists(updated)
    const { KEY_LISTS } = getUserKeys(user?.id)
    try { await AsyncStorage.setItem(KEY_LISTS, JSON.stringify(updated)) } catch {}
    if (selectedList?.id === listId) {
      setSelectedList(updated.find(l => l.id === listId) || null)
    }
  }

  const handleRemoveFav = async (id) => {
    const updated = favourites.filter(f => f !== id)
    setFavourites(updated)
    const { KEY_FAVS } = getUserKeys(user?.id)
    try { await AsyncStorage.setItem(KEY_FAVS, JSON.stringify(updated)) } catch {}
  }

  const favRestaurants = allRestaurants.filter(r => favourites.includes(r.id?.toString()))
  const role           = roleConfig[user?.role] ?? roleConfig.user
  const isRestaurant   = user?.role === 'restaurant'

  return (
    <View style={s.root}>

      <EditModal
        visible={editVisible}
        user={user}
        dob={dob}
        userId={user?.id}
        onClose={() => setEditVisible(false)}
        onSave={(updated, updatedDob) => { setUser(updated); setDob(updatedDob); setEditVisible(false) }}
      />

      <ListDetailModal
        visible={listDetailVisible}
        list={selectedList}
        restaurants={allRestaurants}
        onClose={() => setListDetailVisible(false)}
        onRemove={handleRemoveFromList}
        navigation={navigation}
      />

      {/* ── Header ── */}
      <View style={s.header}>
        <Text style={s.headerLabel}>Account</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.body}>

        {/* ── Hero Card ── */}
        <View style={s.heroCard}>

          {/* ✅ AvatarPicker — per-user, self-contained */}
          <View style={s.avatarWrap}>
            <AvatarPicker userId={user?.id} name={user?.name} size={80} />
          </View>

          <Text style={s.heroName} numberOfLines={1}>{user?.name || 'Your Name'}</Text>

          <View style={s.heroStats}>
            <View style={s.heroStatItem}>
              <Text style={s.heroStatNum}>{confirmedCount}</Text>
              <Text style={s.heroStatLabel}>Bookings</Text>
            </View>
            <View style={s.heroStatDivider} />
            <View style={s.heroStatItem}>
              <Text style={s.heroStatNum}>{favourites.length}</Text>
              <Text style={s.heroStatLabel}>Favourites</Text>
            </View>
            <View style={s.heroStatDivider} />
            <View style={s.heroStatItem}>
              <Text style={s.heroStatNum}>
                {user?.createdAt ? new Date(user.createdAt).getFullYear() : new Date().getFullYear()}
              </Text>
              <Text style={s.heroStatLabel}>Member Since</Text>
            </View>
          </View>
        </View>

        {/* ── Profile Details ── */}
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionLabel}>Profile Details</Text>
            <TouchableOpacity style={s.editBtn} onPress={() => setEditVisible(true)} activeOpacity={0.8}>
              <Text style={s.editBtnTxt}>Edit</Text>
            </TouchableOpacity>
          </View>
          <View style={s.infoCard}>
            <InfoRow label="Name"          value={user?.name  || '—'} />
            <View style={s.infoDivider} />
            <InfoRow label="Email"         value={user?.email || '—'} />
            <View style={s.infoDivider} />
            <InfoRow label="Phone"         value={user?.phone || '—'} />
            <View style={s.infoDivider} />
            <InfoRow label="Date Of Birth" value={dob || '—'} />
            <View style={s.infoDivider} />
            <InfoRow label="Account Type"  value={role.label} />
            {isRestaurant && (
              <>
                <View style={s.infoDivider} />
                <InfoRow label="Restaurant Phone" value={user?.restaurantPhone || user?.phone || '—'} />
                <View style={s.infoDivider} />
                <InfoRow label="Restaurant Email" value={user?.restaurantEmail || user?.email || '—'} />
              </>
            )}
          </View>
        </View>

        {/* ── Favourites ── */}
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionLabel}>Favourites</Text>
            {favRestaurants.length > 0 && (
              <View style={s.countBadge}>
                <Text style={s.countBadgeTxt}>{favRestaurants.length}</Text>
              </View>
            )}
          </View>

          {favRestaurants.length === 0 ? (
            <View style={s.emptyBox}>
              <Icon name="heart" size={20} color={SUB} />
              <Text style={s.emptyTxt}>No favourites yet</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Home')} style={s.exploreBtn}>
                <Text style={s.exploreBtnTxt}>Browse Restaurants</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.favScroll}>
              {favRestaurants.map(r => (
                <TouchableOpacity
                  key={r.id}
                  style={s.favCard}
                  activeOpacity={0.85}
                  onPress={() => navigation.navigate('Reservation', { restaurant: r })}
                >
                  <Image source={{ uri: getThumb(r.id) }} style={s.favImg} />
                  <TouchableOpacity
                    style={s.favRemoveBtn}
                    onPress={() => handleRemoveFav(r.id?.toString())}
                    hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  >
                    <Icon name="x" size={10} color={SUB1} />
                  </TouchableOpacity>
                  <View style={s.favOverlay} />
                  <Text style={s.favName} numberOfLines={2}>{r.name}</Text>
                  <Text style={s.favLoc} numberOfLines={1}>{r.location}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>

        {/* ── My Lists ── */}
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionLabel}>My Lists</Text>
            {lists.length > 0 && (
              <View style={s.countBadge}>
                <Text style={s.countBadgeTxt}>{lists.length}</Text>
              </View>
            )}
          </View>

          {lists.length === 0 ? (
            <View style={s.emptyBox}>
              <Icon name="bookmark" size={20} color={SUB} />
              <Text style={s.emptyTxt}>No lists yet</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Home')} style={s.exploreBtn}>
                <Text style={s.exploreBtnTxt}>Create A List From Home</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={s.infoCard}>
              {lists.map((list, i) => {
                const thumbs = list.restaurantIds.slice(0, 3).map(id => {
                  const r = allRestaurants.find(r2 => r2.id?.toString() === id)
                  return r ? getThumb(r.id) : null
                }).filter(Boolean)

                return (
                  <View key={list.id}>
                    {i > 0 && <View style={s.infoDivider} />}
                    <TouchableOpacity
                      style={s.listRow}
                      activeOpacity={0.82}
                      onPress={() => { setSelectedList(list); setListDetailVisible(true) }}
                    >
                      <View style={s.thumbStack}>
                        {thumbs.length > 0
                          ? thumbs.slice(0, 2).map((uri, idx) => (
                            <Image key={idx} source={{ uri }} style={[s.stackThumb, { left: idx * 12, zIndex: 2 - idx }]} />
                          ))
                          : <View style={[s.stackThumb, { left: 0, backgroundColor: '#1a1a1a' }]} />
                        }
                      </View>
                      <View style={s.listInfo}>
                        <Text style={s.listName}>{list.name}</Text>
                        <Text style={s.listCount}>{list.restaurantIds.length} Place{list.restaurantIds.length !== 1 ? 's' : ''}</Text>
                      </View>
                      <Icon name="chevron-right" size={14} color={SUB} />
                    </TouchableOpacity>
                  </View>
                )
              })}
            </View>
          )}
        </View>

        {/* ── Recent Reservations ── */}
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionLabel}>{isRestaurant ? 'Recent Bookings' : 'Recent Reservations'}</Text>
            {!isRestaurant && (
              <TouchableOpacity onPress={() => navigation.navigate('MyBookings')}>
                <Text style={s.viewAll}>See All</Text>
              </TouchableOpacity>
            )}
          </View>

          {loadingReservations ? (
            <ActivityIndicator color={ACCENT} style={{ paddingVertical: 20 }} size="small" />
          ) : myReservations.length === 0 ? (
            <View style={s.emptyBox}>
              <Text style={s.emptyTxt}>No Upcoming Reservations</Text>
              {!isRestaurant && (
                <TouchableOpacity onPress={() => navigation.navigate('Home')} style={s.exploreBtn}>
                  <Text style={s.exploreBtnTxt}>Explore Restaurants</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <View style={s.infoCard}>
              {myReservations.map((res, i) => {
                const st = STATUS_COLOR[res.status] || STATUS_COLOR.pending
                return (
                  <View key={res.id}>
                    {i > 0 && <View style={s.infoDivider} />}
                    <View style={s.resRow}>
                      <View style={s.resMain}>
                        <Text style={s.resName} numberOfLines={1}>{getReservationTitle(res)}</Text>
                        <Text style={s.resMeta}>{formatDate(res.date)}  ·  {res.time}  ·  {res.guests} Guests</Text>
                      </View>
                      <View style={[s.statusBadge, { borderColor: st.border }]}>
                        <Text style={[s.statusTxt, { color: st.color }]}>
                          {res.status.charAt(0).toUpperCase() + res.status.slice(1)}
                        </Text>
                      </View>
                    </View>
                  </View>
                )
              })}
            </View>
          )}
        </View>

        {/* ── Contact & Support ── */}
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionLabel}>Contact & Support</Text>
          </View>
          <View style={s.infoCard}>
            {SUPPORT_ITEMS.map((item, i) => (
              <View key={item.id}>
                {i > 0 && <View style={s.infoDivider} />}
                <TouchableOpacity style={s.contactRow} onPress={item.onPress} activeOpacity={0.7}>
                  <View style={s.contactLeft}>
                    <View style={s.contactIconWrap}>
                      <Icon name={item.icon} size={15} color={ACCENT} />
                    </View>
                    <Text style={s.contactLabel}>{item.label}</Text>
                  </View>
                  <View style={s.contactRight}>
                    <Text style={s.contactValue} numberOfLines={1}>{item.value}</Text>
                    <Icon name="chevron-right" size={14} color={SUB} />
                  </View>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        </View>

        {/* ── Logout ── */}
        <View style={s.section}>
          <TouchableOpacity style={s.logoutBtn} onPress={handleLogout} activeOpacity={0.8}>
            <Icon name="log-out" size={15} color={ACCENT} />
            <Text style={s.logoutTxt}>Sign Out</Text>
          </TouchableOpacity>
        </View>

      </ScrollView>
    </View>
  )
}

function InfoRow({ label, value }) {
  return (
    <View style={s.infoRow}>
      <Text style={s.infoLabel}>{label}</Text>
      <Text style={s.infoValue} numberOfLines={1}>{value}</Text>
    </View>
  )
}

/* ─── Styles ──────────────────────────────────────────────────────────── */
const s = StyleSheet.create({
  root:   { flex: 1, backgroundColor: BG },
  header: {
    paddingTop: Platform.OS === 'ios' ? 60 : 44,
    paddingBottom: 16, paddingHorizontal: 24,
    borderBottomWidth: 1, borderBottomColor: BORDER,
  },
  headerLabel: { fontSize: 28, fontWeight: '700', color: TXT, letterSpacing: -0.5 },
  body:        { paddingBottom: 60 },

  heroCard: {
    marginHorizontal: 16, marginTop: 20, marginBottom: 8,
    backgroundColor: '#0d0d0d', borderRadius: 16,
    borderWidth: 1, borderColor: BORDER,
    alignItems: 'center', paddingVertical: 28, paddingHorizontal: 20,
  },
  avatarWrap: { marginBottom: 14 },

  heroName:        { fontSize: 22, fontWeight: '600', color: TXT, letterSpacing: -0.3, marginBottom: 20 },
  heroStats:       { flexDirection: 'row', alignItems: 'center', gap: 24 },
  heroStatItem:    { alignItems: 'center', gap: 4 },
  heroStatNum:     { fontSize: 22, fontWeight: '700', color: TXT },
  heroStatLabel:   { fontSize: 10, color: SUB, letterSpacing: 1.5, textTransform: 'uppercase' },
  heroStatDivider: { width: 1, height: 28, backgroundColor: BORDER },

  section: { paddingHorizontal: 16, paddingTop: 24 },
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 12, paddingHorizontal: 4,
  },
  sectionLabel: { fontSize: 11, color: SUB2, letterSpacing: 1.5, textTransform: 'uppercase', fontWeight: '600' },
  viewAll:      { fontSize: 12, color: ACCENT, letterSpacing: 0.3, fontWeight: '500' },
  editBtn:      { paddingHorizontal: 14, paddingVertical: 6, borderWidth: 1, borderColor: BORDER, borderRadius: 8 },
  editBtnTxt:   { fontSize: 11, color: SUB2, letterSpacing: 0.5, fontWeight: '500' },

  countBadge:    { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 99, backgroundColor: 'rgba(232,71,42,0.12)', borderWidth: 1, borderColor: 'rgba(232,71,42,0.25)' },
  countBadgeTxt: { fontSize: 11, fontWeight: '700', color: ACCENT },

  infoCard:    { backgroundColor: '#0d0d0d', borderRadius: 14, borderWidth: 1, borderColor: BORDER, overflow: 'hidden' },
  infoRow:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 15, paddingHorizontal: 16 },
  infoDivider: { height: 1, backgroundColor: BORDER },
  infoLabel:   { fontSize: 13, color: SUB, letterSpacing: 0.2 },
  infoValue:   { fontSize: 13, fontWeight: '500', color: TXT, maxWidth: '60%', textAlign: 'right' },

  favScroll:    { gap: 10, paddingBottom: 4, paddingLeft: 2 },
  favCard:      { width: 130, height: 160, borderRadius: 12, overflow: 'hidden', backgroundColor: '#1a1a1a', borderWidth: 1, borderColor: BORDER },
  favImg:       { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%' },
  favOverlay:   { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)' },
  favName:      { position: 'absolute', bottom: 22, left: 8, right: 8, fontSize: 12, fontWeight: '700', color: TXT, lineHeight: 16 },
  favLoc:       { position: 'absolute', bottom: 8, left: 8, right: 8, fontSize: 10, color: 'rgba(255,255,255,0.55)' },
  favRemoveBtn: { position: 'absolute', top: 6, right: 6, width: 20, height: 20, borderRadius: 10, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', zIndex: 5, borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' },

  listRow:    { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16, gap: 12 },
  thumbStack: { width: 52, height: 40, position: 'relative' },
  stackThumb: { position: 'absolute', width: 38, height: 40, borderRadius: 8, borderWidth: 1, borderColor: BORDER },
  listInfo:   { flex: 1, gap: 3 },
  listName:   { fontSize: 14, fontWeight: '700', color: TXT },
  listCount:  { fontSize: 12, color: SUB },

  contactRow:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, paddingHorizontal: 16 },
  contactLeft:     { flexDirection: 'row', alignItems: 'center', gap: 12 },
  contactIconWrap: { width: 32, height: 32, borderRadius: 8, backgroundColor: 'rgba(232,71,42,0.1)', justifyContent: 'center', alignItems: 'center' },
  contactLabel:    { fontSize: 13, color: TXT, fontWeight: '500' },
  contactRight:    { flexDirection: 'row', alignItems: 'center', gap: 6 },
  contactValue:    { fontSize: 12, color: SUB1, maxWidth: 160, textAlign: 'right' },

  emptyBox:      { backgroundColor: '#0d0d0d', borderRadius: 14, borderWidth: 1, borderColor: BORDER, paddingVertical: 28, paddingHorizontal: 20, alignItems: 'center', gap: 12 },
  emptyTxt:      { fontSize: 14, color: SUB, fontWeight: '400' },
  exploreBtn:    {},
  exploreBtnTxt: { fontSize: 13, color: ACCENT, letterSpacing: 0.3, fontWeight: '500' },

  resRow:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, paddingHorizontal: 16 },
  resMain:     { flex: 1, gap: 4, marginRight: 12 },
  resName:     { fontSize: 14, fontWeight: '500', color: TXT },
  resMeta:     { fontSize: 11, color: SUB, letterSpacing: 0.2 },
  statusBadge: { borderWidth: 1, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 },
  statusTxt:   { fontSize: 10, fontWeight: '600', letterSpacing: 0.5 },

  logoutBtn: { paddingVertical: 15, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 8, borderWidth: 1, borderColor: ACCENT, borderRadius: 12 },
  logoutTxt: { fontSize: 14, color: ACCENT, letterSpacing: 0.5, fontWeight: '500' },
})

/* ─── Edit Modal Styles ───────────────────────────────────────────────── */
const em = StyleSheet.create({
  backdrop:       { flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', justifyContent: 'flex-end', alignItems: 'center' },
  sheet:          { width: '100%', backgroundColor: '#080808', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 28, paddingBottom: Platform.OS === 'ios' ? 48 : 28, borderTopWidth: 1, borderColor: '#1a1a1a', gap: 20 },
  handle:         { width: 36, height: 3, borderRadius: 2, backgroundColor: MUTED, alignSelf: 'center', marginBottom: 4 },
  title:          { fontSize: 20, fontWeight: '300', color: TXT, letterSpacing: 0.5 },
  fieldGroup:     { borderWidth: 1, borderColor: '#1a1a1a', borderRadius: 12, overflow: 'hidden', backgroundColor: '#0d0d0d' },
  field:          { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, gap: 12 },
  divider:        { height: 1, backgroundColor: '#1a1a1a' },
  fieldLabel:     { fontSize: 10, color: SUB2, letterSpacing: 1.5, textTransform: 'uppercase', width: 56 },
  input:          { flex: 1, fontSize: 15, fontWeight: '300', color: TXT, paddingVertical: 0 },
  dobRow:         { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dobValue:       { fontSize: 15, fontWeight: '300', color: TXT },
  dobPlaceholder: { color: SUB },
  actions:        { flexDirection: 'row', gap: 10 },
  cancelBtn:      { flex: 1, paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: '#1a1a1a', borderRadius: 10 },
  cancelTxt:      { fontSize: 13, color: SUB, letterSpacing: 0.5 },
  saveBtn:        { flex: 1, paddingVertical: 14, alignItems: 'center', backgroundColor: ACCENT, borderRadius: 10 },
  saveTxt:        { fontSize: 13, color: BG, fontWeight: '600', letterSpacing: 0.5 },
})