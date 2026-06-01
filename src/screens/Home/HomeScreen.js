import React, { useState, useEffect, useRef, useCallback } from 'react'
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator, RefreshControl,
  TextInput, StatusBar, Platform, ScrollView,
  Dimensions, Image, Animated, Modal,
} from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { getUser } from '../../store/authStore'
import api from '../../services/api'

const { width: SW, height: SH } = Dimensions.get('window')

const C = {
  bg:          '#000000',
  bgCard:      '#111111',
  bgInput:     '#141414',
  bgDeep:      '#0a0a0a',
  bgSheet:     '#0d0d0d',
  border:      '#1e1e1e',
  borderMid:   '#272727',
  accent:      '#f04e37',
  slotBlue:    '#f04e37',
  white:       '#ffffff',
  textPrimary: '#f0ede8',
  textSecond:  '#8a8580',
  textThird:   '#3a3734',
  mapBg:       '#1a2535',
  green:       '#10b981',
}

const FEATURED = [
  { id: 'f1', label: 'Guides',       title: 'The My Table Guide to\nDate Night',    sub: 'Every romance, new or old, comfortable or awkward, is tested.',      img: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=700&q=80' },
  { id: 'f2', label: 'Trending',     title: 'Patio Season\nIs Here',                sub: 'Prime outdoor dining. Book before it fills up.',                      img: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=700&q=80' },
  { id: 'f3', label: 'New Openings', title: 'Fresh Tables\nThis Week',              sub: 'The newest restaurants worth your time right now.',                   img: 'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=700&q=80' },
]

const FILTERS = ['All', 'Favourites', 'Fine Dining', 'Casual', 'Brunch', 'Rooftop', 'Italian', 'Asian', 'Steakhouse']

const THUMB_IMGS = [
  'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600&q=80',
  'https://images.unsplash.com/photo-1544148103-0773bf10d330?w=600&q=80',
  'https://images.unsplash.com/photo-1592417817098-8fd3d9eb14a5?w=600&q=80',
  'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=600&q=80',
  'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=600&q=80',
  'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=600&q=80',
  'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&q=80',
  'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600&q=80',
  'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=600&q=80',
  'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=600&q=80',
  'https://images.unsplash.com/photo-1481833761820-0509d3217039?w=600&q=80',
  'https://images.unsplash.com/photo-1424847651672-bf20a4b0982b?w=600&q=80',
  'https://images.unsplash.com/photo-1466978913421-dad2ebd01d17?w=600&q=80',
  'https://images.unsplash.com/photo-1432139555190-58524dae6a55?w=600&q=80',
  'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=600&q=80',
  'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&q=80',
  'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=600&q=80',
  'https://images.unsplash.com/photo-1484723091739-30a097e8f929?w=600&q=80',
  'https://images.unsplash.com/photo-1473093226795-af9932fe5856?w=600&q=80',
  'https://images.unsplash.com/photo-1498654896293-37aacf113fd9?w=600&q=80',
]

const TOASTS = [
  'Bhook lagi hee? Table book karo abhi.',
  'Table nahi mil raha? Hum hain na.',
  'Ghar ka khana khaya toh khaya, ab kuch fancy karo.',
  'Aaj ka plan: Khaana. Location: Tum decide karo.',
  'Sirf scroll mat karo, kuch book bhi karo!',
  'Pehle table, phir baaki sab.',
  'Hungry or just bored? Either way, book a table.',
  'Kal ka plan aaj bana lo. Tables bhar jaati hain.',
]

// ─── User-specific AsyncStorage keys ─────────────────────────────────────────
const getUserKeys = (userId) => ({
  KEY_FAVS:  `user_favourites_${userId}`,
  KEY_LISTS: `user_restaurant_lists_${userId}`,
})

async function loadFavs(userId)       { try { const { KEY_FAVS }  = getUserKeys(userId); const v = await AsyncStorage.getItem(KEY_FAVS);  return v ? JSON.parse(v) : [] } catch { return [] } }
async function saveFavs(ids, userId)  { try { const { KEY_FAVS }  = getUserKeys(userId); await AsyncStorage.setItem(KEY_FAVS, JSON.stringify(ids)) } catch {} }
async function loadLists(userId)      { try { const { KEY_LISTS } = getUserKeys(userId); const v = await AsyncStorage.getItem(KEY_LISTS); return v ? JSON.parse(v) : [] } catch { return [] } }
async function saveLists(lists, userId) { try { const { KEY_LISTS } = getUserKeys(userId); await AsyncStorage.setItem(KEY_LISTS, JSON.stringify(lists)) } catch {} }

function getThumb(id) {
  return THUMB_IMGS[parseInt(id, 10) % THUMB_IMGS.length]
    || 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&q=80'
}

function generateTimeSlots(openingTime, closingTime) {
  try {
    const parseAny = (raw) => {
      if (!raw) return null
      raw = raw.trim()
      const upper = raw.toUpperCase()
      const isPM  = upper.includes('PM')
      const isAM  = upper.includes('AM')
      const clean = raw.replace(/AM|PM/gi, '').trim()
      const [hStr, mStr] = clean.split(':')
      let h = parseInt(hStr, 10)
      const m = parseInt(mStr || '0', 10)
      if (isPM && h !== 12) h += 12
      if (isAM && h === 12) h = 0
      return h * 60 + m
    }
    const startMin = parseAny(openingTime)
    const endMin   = parseAny(closingTime)
    if (startMin === null || endMin === null) return []
    const slots = []
    const effectiveEnd = endMin <= startMin ? endMin + 24 * 60 : endMin
    for (let t = startMin; t <= effectiveEnd; t += 30) {
      const h  = Math.floor(t / 60) % 24
      const m  = t % 60
      const hh = h % 12 || 12
      const ap = h < 12 ? 'AM' : 'PM'
      slots.push(`${hh}:${String(m).padStart(2, '0')} ${ap}`)
    }
    return slots
  } catch {
    return ['5:00 PM', '5:15 PM', '5:30 PM', '5:45 PM', '6:00 PM']
  }
}

/* ─── Funny Toast ─────────────────────────────────────────────────────────── */
function FunnyToast({ msg, visible }) {
  const translateY = useRef(new Animated.Value(80)).current
  const opacity    = useRef(new Animated.Value(0)).current
  useEffect(() => {
    if (visible && msg) {
      Animated.parallel([
        Animated.spring(translateY, { toValue: 0,  useNativeDriver: true, tension: 70, friction: 10 }),
        Animated.timing(opacity,    { toValue: 1,  duration: 220, useNativeDriver: true }),
      ]).start()
    } else {
      Animated.parallel([
        Animated.timing(translateY, { toValue: 80, duration: 260, useNativeDriver: true }),
        Animated.timing(opacity,    { toValue: 0,  duration: 220, useNativeDriver: true }),
      ]).start()
    }
  }, [visible, msg])
  return (
    <Animated.View style={[toastSt.wrap, { opacity, transform: [{ translateY }] }]} pointerEvents="none">
      <View style={toastSt.pill}><Text style={toastSt.text}>{msg}</Text></View>
    </Animated.View>
  )
}
const toastSt = StyleSheet.create({
  wrap: { position: 'absolute', bottom: 24, left: 20, right: 20, alignItems: 'center', zIndex: 999 },
  pill: { backgroundColor: '#1c1c1c', borderRadius: 20, borderWidth: 1, borderColor: '#2a2a2a', paddingHorizontal: 18, paddingVertical: 11, maxWidth: SW - 40 },
  text: { color: C.textPrimary, fontSize: 13, fontWeight: '600', textAlign: 'center', lineHeight: 19 },
})

/* ─── Map Placeholder ─────────────────────────────────────────────────────── */
function MapPlaceholder({ children }) {
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: C.mapBg, justifyContent: 'center', alignItems: 'center' }]}>
      <View style={phSt.roadH1} /><View style={phSt.roadH2} /><View style={phSt.roadV1} /><View style={phSt.roadV2} />
      <View style={phSt.card}>
        <View style={phSt.mapIconWrap}>
          <View style={phSt.mapIconCircle} />
          <View style={phSt.mapIconDot} />
          <View style={phSt.mapIconTail} />
        </View>
        <Text style={phSt.title}>Map Coming Soon</Text>
        <Text style={phSt.sub}>API integration ke baad{'\n'}yahan live map ayega</Text>
      </View>
      {children}
    </View>
  )
}
const phSt = StyleSheet.create({
  roadH1: { position: 'absolute', left: 0, right: 0, top: '45%', height: 6, backgroundColor: '#243447', opacity: 0.8 },
  roadH2: { position: 'absolute', left: 0, right: 0, top: '28%', height: 3, backgroundColor: '#1e3040', opacity: 0.6 },
  roadV1: { position: 'absolute', top: 0, bottom: 0, left: '30%', width: 4, backgroundColor: '#243447', opacity: 0.7 },
  roadV2: { position: 'absolute', top: 0, bottom: 0, left: '68%', width: 2.5, backgroundColor: '#1e3040', opacity: 0.5 },
  card:   { backgroundColor: 'rgba(0,0,0,0.76)', borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)', paddingHorizontal: 24, paddingVertical: 20, alignItems: 'center', maxWidth: 210, zIndex: 2 },
  mapIconWrap:   { alignItems: 'center', marginBottom: 12, width: 32, height: 38 },
  mapIconCircle: { width: 28, height: 28, borderRadius: 14, borderWidth: 2.5, borderColor: C.accent, backgroundColor: 'rgba(240,78,55,0.15)' },
  mapIconDot:    { position: 'absolute', top: 9, left: 9, width: 10, height: 10, borderRadius: 5, backgroundColor: C.accent },
  mapIconTail:   { width: 0, height: 0, borderLeftWidth: 5, borderRightWidth: 5, borderTopWidth: 9, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: C.accent, marginTop: -1 },
  title: { fontSize: 14, fontWeight: '700', color: C.textPrimary, marginBottom: 6, letterSpacing: -0.2 },
  sub:   { fontSize: 12, color: C.textSecond, textAlign: 'center', lineHeight: 18 },
})

/* ─── Map Section ─────────────────────────────────────────────────────────── */
function MapSection({ restaurants, onMarkerPress, onViewPress, restaurantCount }) {
  const MapContent = ({ children }) => {
    if (Platform.OS === 'web') return <MapPlaceholder>{children}</MapPlaceholder>
    return <MapPlaceholder>{children}</MapPlaceholder>
  }
  const overlays = (
    <>
      <View style={mapSt.topOverlay}>
        <View style={mapSt.searchBar}>
          <View style={mapSt.searchMagWrap}>
            <View style={mapSt.searchMagCircle} />
            <View style={mapSt.searchMagHandle} />
          </View>
          <Text style={mapSt.searchText}>Search   Karachi, PK</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={mapSt.filterRow}>
          <View style={mapSt.filterPill}>
            <View style={mapSt.forkIcon}><View style={mapSt.forkLeft} /><View style={mapSt.forkMid} /><View style={mapSt.forkRight} /></View>
            <Text style={mapSt.filterText}>Available</Text>
          </View>
          <View style={mapSt.filterPill}><Text style={mapSt.filterPillA}>A</Text><Text style={mapSt.filterText}>Global Dining Access</Text></View>
          <View style={mapSt.filterPill}><Text style={mapSt.filterText}>Collections</Text></View>
          <View style={mapSt.filterPill}><Text style={mapSt.filterText}>List</Text></View>
        </ScrollView>
      </View>
      <View style={mapSt.locationBtn}><View style={mapSt.arrowIcon} /></View>
      <View style={mapSt.bottomSheet}>
        <View style={mapSt.sheetHandle} />
        <TouchableOpacity style={mapSt.viewBtn} onPress={onViewPress} activeOpacity={0.85}>
          <Text style={mapSt.viewBtnText}>View Restaurants</Text>
          <View style={mapSt.viewBtnBadge}><Text style={mapSt.viewBtnBadgeText}>{restaurantCount}</Text></View>
        </TouchableOpacity>
      </View>
    </>
  )
  return <View style={mapSt.container}><MapContent>{overlays}</MapContent></View>
}
const mapSt = StyleSheet.create({
  container:    { height: SH * 0.5, backgroundColor: C.mapBg, position: 'relative' },
  topOverlay:   { position: 'absolute', top: Platform.OS === 'ios' ? 50 : 32, left: 0, right: 0, paddingHorizontal: 10, gap: 8, zIndex: 10 },
  searchBar:    { backgroundColor: 'rgba(0,0,0,0.92)', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 13, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)' },
  searchMagWrap:   { width: 16, height: 16, position: 'relative' },
  searchMagCircle: { width: 10, height: 10, borderRadius: 5, borderWidth: 1.8, borderColor: '#9a9590', position: 'absolute', top: 0, left: 0 },
  searchMagHandle: { width: 6, height: 1.8, backgroundColor: '#9a9590', position: 'absolute', bottom: 0, right: 0, transform: [{ rotate: '45deg' }] },
  searchText:   { fontSize: 15, color: C.textPrimary, fontWeight: '400', opacity: 0.7, flex: 1 },
  filterRow:    { flexDirection: 'row', gap: 8, paddingRight: 10 },
  filterPill:   { backgroundColor: 'rgba(0,0,0,0.88)', borderRadius: 99, paddingHorizontal: 13, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' },
  filterText:   { fontSize: 13, color: C.textPrimary, fontWeight: '600' },
  filterPillA:  { fontSize: 14, color: C.textPrimary, fontWeight: '800', fontStyle: 'italic' },
  forkIcon:     { width: 10, height: 16, position: 'relative', justifyContent: 'flex-end' },
  forkLeft:     { position: 'absolute', top: 0, left: 0,   width: 2, height: 8,  backgroundColor: C.textPrimary, borderRadius: 1 },
  forkMid:      { position: 'absolute', top: 0, left: 4,   width: 2, height: 10, backgroundColor: C.textPrimary, borderRadius: 1 },
  forkRight:    { position: 'absolute', top: 0, right: 0,  width: 2, height: 8,  backgroundColor: C.textPrimary, borderRadius: 1 },
  locationBtn:  { position: 'absolute', bottom: 84, right: 12, width: 42, height: 42, backgroundColor: 'rgba(0,0,0,0.88)', borderRadius: 10, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', zIndex: 10 },
  arrowIcon:    { width: 0, height: 0, borderLeftWidth: 7, borderRightWidth: 7, borderBottomWidth: 12, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: C.textPrimary, transform: [{ rotate: '30deg' }] },
  bottomSheet:  { position: 'absolute', bottom: 0, left: 0, right: 0, alignItems: 'center', paddingBottom: 14, paddingTop: 8, zIndex: 10 },
  sheetHandle:  { width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.28)', marginBottom: 14 },
  viewBtn:      { backgroundColor: C.accent, borderRadius: 99, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 30, paddingVertical: 14, gap: 10 },
  viewBtnText:  { fontSize: 15, fontWeight: '800', color: C.white, letterSpacing: -0.2 },
  viewBtnBadge: { backgroundColor: 'rgba(255,255,255,0.22)', borderRadius: 99, paddingHorizontal: 8, paddingVertical: 2 },
  viewBtnBadgeText: { fontSize: 12, fontWeight: '700', color: C.white },
})

/* ─── Add To List Modal ───────────────────────────────────────────────────── */
function AddToListModal({ visible, restaurant, lists, favourites, onClose, onToggleFav, onAddToList, onCreateList }) {
  const [newListName, setNewListName] = useState('')
  const [creating, setCreating]       = useState(false)
  const isFav = favourites.includes(restaurant?.id?.toString())

  const handleCreate = () => {
    if (!newListName.trim()) return
    onCreateList(newListName.trim())
    setNewListName('')
    setCreating(false)
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableOpacity style={atl.overlay} activeOpacity={1} onPress={onClose}>
        <TouchableOpacity activeOpacity={1} style={atl.sheet}>
          <View style={atl.handle} />

          {/* Restaurant preview */}
          {restaurant && (
            <View style={atl.preview}>
              <Image source={{ uri: getThumb(restaurant.id) }} style={atl.previewImg} />
              <View style={atl.previewInfo}>
                <Text style={atl.previewName} numberOfLines={1}>{restaurant.name}</Text>
                <Text style={atl.previewLoc} numberOfLines={1}>{restaurant.location}</Text>
              </View>
            </View>
          )}

          <View style={atl.divider} />

          {/* Favourite toggle */}
          <TouchableOpacity
            style={atl.row}
            onPress={() => onToggleFav(restaurant?.id?.toString())}
            activeOpacity={0.75}
          >
            <View style={[atl.rowIconBox, isFav && { backgroundColor: 'rgba(240,78,55,0.12)', borderColor: 'rgba(240,78,55,0.3)' }]}>
              <View style={[atl.heartBase, isFav && { borderColor: C.accent }]}>
                <View style={[atl.heartL, isFav && { borderColor: C.accent }]} />
                <View style={[atl.heartR, isFav && { borderColor: C.accent }]} />
                <View style={[atl.heartTip, isFav && { borderTopColor: C.accent }]} />
              </View>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={atl.rowTitle}>{isFav ? 'Saved To Favourites' : 'Add To Favourites'}</Text>
              <Text style={atl.rowSub}>{isFav ? 'Tap To Remove' : 'Quick-save This Spot'}</Text>
            </View>
            {isFav && <View style={atl.checkDot}><Text style={atl.checkMark}>✓</Text></View>}
          </TouchableOpacity>

          <View style={atl.divider} />

          {/* Existing lists */}
          <Text style={atl.sectionLabel}>Your Lists</Text>

          {lists.length === 0 && !creating && (
            <Text style={atl.emptyListText}>No lists yet. Create one below.</Text>
          )}

          {lists.map(list => {
            const inList = list.restaurantIds.includes(restaurant?.id?.toString())
            return (
              <TouchableOpacity
                key={list.id}
                style={atl.row}
                onPress={() => onAddToList(list.id, restaurant?.id?.toString())}
                activeOpacity={0.75}
              >
                <View style={[atl.rowIconBox, inList && { backgroundColor: 'rgba(16,185,129,0.1)', borderColor: 'rgba(16,185,129,0.3)' }]}>
                  <View style={atl.listIconLines}>
                    <View style={[atl.listLine, inList && { backgroundColor: C.green }]} />
                    <View style={[atl.listLine, { width: 10 }, inList && { backgroundColor: C.green }]} />
                    <View style={[atl.listLine, { width: 14 }, inList && { backgroundColor: C.green }]} />
                  </View>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={atl.rowTitle}>{list.name}</Text>
                  <Text style={atl.rowSub}>{list.restaurantIds.length} Place{list.restaurantIds.length !== 1 ? 's' : ''}</Text>
                </View>
                {inList && <View style={[atl.checkDot, { backgroundColor: 'rgba(16,185,129,0.15)', borderColor: 'rgba(16,185,129,0.35)' }]}><Text style={[atl.checkMark, { color: C.green }]}>✓</Text></View>}
              </TouchableOpacity>
            )
          })}

          {/* Create new list */}
          {creating ? (
            <View style={atl.createRow}>
              <TextInput
                style={atl.createInput}
                placeholder="List name..."
                placeholderTextColor={C.textThird}
                value={newListName}
                onChangeText={setNewListName}
                selectionColor={C.accent}
                autoFocus
              />
              <TouchableOpacity style={atl.createConfirmBtn} onPress={handleCreate} activeOpacity={0.8}>
                <Text style={atl.createConfirmText}>Create</Text>
              </TouchableOpacity>
              <TouchableOpacity style={atl.createCancelBtn} onPress={() => { setCreating(false); setNewListName('') }} activeOpacity={0.8}>
                <Text style={atl.createCancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity style={atl.newListBtn} onPress={() => setCreating(true)} activeOpacity={0.75}>
              <View style={atl.plusBox}><Text style={atl.plusText}>+</Text></View>
              <Text style={atl.newListBtnText}>Create New List</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity style={atl.closeBtn} onPress={onClose} activeOpacity={0.8}>
            <Text style={atl.closeBtnText}>Done</Text>
          </TouchableOpacity>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  )
}
const atl = StyleSheet.create({
  overlay:     { flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', justifyContent: 'flex-end' },
  sheet:       { backgroundColor: C.bgSheet, borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingBottom: Platform.OS === 'ios' ? 34 : 20, paddingHorizontal: 20, paddingTop: 14, borderWidth: 1, borderColor: C.borderMid, borderBottomWidth: 0, maxHeight: SH * 0.82 },
  handle:      { width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.2)', alignSelf: 'center', marginBottom: 20 },

  preview:     { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  previewImg:  { width: 54, height: 54, borderRadius: 10, backgroundColor: C.bgCard },
  previewInfo: { flex: 1 },
  previewName: { fontSize: 16, fontWeight: '800', color: C.textPrimary, letterSpacing: -0.3 },
  previewLoc:  { fontSize: 12, color: C.textSecond, marginTop: 3 },

  divider:     { height: 1, backgroundColor: C.border, marginVertical: 10 },
  sectionLabel:{ fontSize: 11, fontWeight: '700', color: C.textThird, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 6, marginTop: 4 },
  emptyListText:{ fontSize: 13, color: C.textThird, paddingVertical: 8, paddingLeft: 4, marginBottom: 4 },

  row:         { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11 },
  rowIconBox:  { width: 42, height: 42, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: C.border, justifyContent: 'center', alignItems: 'center' },
  rowTitle:    { fontSize: 14, fontWeight: '700', color: C.textPrimary },
  rowSub:      { fontSize: 12, color: C.textThird, marginTop: 2 },

  // Heart icon inside row
  heartBase:   { width: 18, height: 16, position: 'relative', alignItems: 'center' },
  heartL:      { position: 'absolute', top: 0, left: 0, width: 9, height: 9, borderRadius: 5, borderWidth: 1.5, borderColor: C.textSecond, transform: [{ rotate: '-45deg' }, { translateX: 1 }] },
  heartR:      { position: 'absolute', top: 0, right: 0, width: 9, height: 9, borderRadius: 5, borderWidth: 1.5, borderColor: C.textSecond, transform: [{ rotate: '45deg' }, { translateX: -1 }] },
  heartTip:    { position: 'absolute', bottom: 0, left: '50%', width: 0, height: 0, borderLeftWidth: 6, borderRightWidth: 6, borderTopWidth: 8, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: C.textSecond, transform: [{ translateX: -6 }] },

  // List icon
  listIconLines: { gap: 3, alignItems: 'flex-start' },
  listLine:      { width: 16, height: 2, borderRadius: 1, backgroundColor: C.textSecond },

  checkDot:    { width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(240,78,55,0.12)', borderWidth: 1, borderColor: 'rgba(240,78,55,0.3)', justifyContent: 'center', alignItems: 'center' },
  checkMark:   { fontSize: 11, color: C.accent, fontWeight: '800' },

  newListBtn:      { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  plusBox:         { width: 42, height: 42, borderRadius: 12, backgroundColor: 'rgba(240,78,55,0.08)', borderWidth: 1, borderColor: 'rgba(240,78,55,0.25)', justifyContent: 'center', alignItems: 'center' },
  plusText:        { fontSize: 20, color: C.accent, fontWeight: '300', lineHeight: 24 },
  newListBtnText:  { fontSize: 14, fontWeight: '700', color: C.accent },

  createRow:        { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10 },
  createInput:      { flex: 1, backgroundColor: C.bgInput, borderRadius: 10, borderWidth: 1, borderColor: C.border, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: C.textPrimary },
  createConfirmBtn: { backgroundColor: C.accent, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10 },
  createConfirmText:{ fontSize: 13, fontWeight: '700', color: C.white },
  createCancelBtn:  { paddingHorizontal: 10, paddingVertical: 10 },
  createCancelText: { fontSize: 13, fontWeight: '600', color: C.textThird },

  closeBtn:     { marginTop: 14, backgroundColor: C.bgInput, borderRadius: 14, paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: C.border },
  closeBtnText: { fontSize: 14, fontWeight: '700', color: C.textSecond },
})

/* ─── Lists Browser Modal ─────────────────────────────────────────────────── */
function ListsBrowserModal({ visible, lists, restaurants, onClose, onOpenList, onDeleteList }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableOpacity style={lb.overlay} activeOpacity={1} onPress={onClose}>
        <TouchableOpacity activeOpacity={1} style={lb.sheet}>
          <View style={lb.handle} />
          <View style={lb.headerRow}>
            <Text style={lb.headerTitle}>My Lists</Text>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Text style={lb.closeX}>✕</Text>
            </TouchableOpacity>
          </View>

          {lists.length === 0 ? (
            <View style={lb.emptyWrap}>
              <View style={lb.emptyBox}>
                <View style={lb.emptyLines}><View style={lb.emptyLine} /><View style={[lb.emptyLine, { width: 40 }]} /><View style={[lb.emptyLine, { width: 56 }]} /></View>
              </View>
              <Text style={lb.emptyTitle}>No Lists Yet</Text>
              <Text style={lb.emptySub}>Tap The Bookmark Icon On Any Restaurant{'\n'}To Create Your First List.</Text>
            </View>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: SH * 0.55 }}>
              {lists.map(list => {
                const thumbs = list.restaurantIds.slice(0, 3).map(id => {
                  const r = restaurants.find(r2 => r2.id?.toString() === id)
                  return r ? getThumb(r.id) : null
                }).filter(Boolean)
                return (
                  <TouchableOpacity key={list.id} style={lb.listRow} onPress={() => onOpenList(list)} activeOpacity={0.8}>
                    <View style={lb.thumbStack}>
                      {thumbs.slice(0, 2).map((uri, i) => (
                        <Image key={i} source={{ uri }} style={[lb.thumb, { left: i * 14 }]} />
                      ))}
                      {thumbs.length === 0 && <View style={[lb.thumb, { backgroundColor: C.bgCard, borderColor: C.border, left: 0 }]} />}
                    </View>
                    <View style={lb.listInfo}>
                      <Text style={lb.listName}>{list.name}</Text>
                      <Text style={lb.listCount}>{list.restaurantIds.length} Place{list.restaurantIds.length !== 1 ? 's' : ''}</Text>
                    </View>
                    <TouchableOpacity onPress={() => onDeleteList(list.id)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} style={lb.deleteBtn}>
                      <Text style={lb.deleteText}>✕</Text>
                    </TouchableOpacity>
                  </TouchableOpacity>
                )
              })}
            </ScrollView>
          )}

          <TouchableOpacity style={atl.closeBtn} onPress={onClose} activeOpacity={0.8}>
            <Text style={atl.closeBtnText}>Close</Text>
          </TouchableOpacity>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  )
}
const lb = StyleSheet.create({
  overlay:   { flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', justifyContent: 'flex-end' },
  sheet:     { backgroundColor: C.bgSheet, borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingBottom: Platform.OS === 'ios' ? 34 : 20, paddingHorizontal: 20, paddingTop: 14, borderWidth: 1, borderColor: C.borderMid, borderBottomWidth: 0 },
  handle:    { width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.2)', alignSelf: 'center', marginBottom: 18 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  headerTitle:{ fontSize: 18, fontWeight: '800', color: C.textPrimary, letterSpacing: -0.3 },
  closeX:    { fontSize: 15, color: C.textThird },

  emptyWrap: { paddingVertical: 36, alignItems: 'center', gap: 10 },
  emptyBox:  { width: 56, height: 56, borderRadius: 14, backgroundColor: C.bgCard, borderWidth: 1, borderColor: C.border, justifyContent: 'center', alignItems: 'center', marginBottom: 6 },
  emptyLines:{ gap: 5, alignItems: 'center' },
  emptyLine: { width: 24, height: 2.5, borderRadius: 1.5, backgroundColor: C.textThird },
  emptyTitle:{ fontSize: 16, fontWeight: '700', color: C.textPrimary },
  emptySub:  { fontSize: 13, color: C.textThird, textAlign: 'center', lineHeight: 19 },

  listRow:   { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.border, gap: 14 },
  thumbStack:{ width: 58, height: 44, position: 'relative' },
  thumb:     { position: 'absolute', width: 40, height: 44, borderRadius: 8, backgroundColor: '#1a1a1a', borderWidth: 1, borderColor: C.border },
  listInfo:  { flex: 1, gap: 3 },
  listName:  { fontSize: 15, fontWeight: '700', color: C.textPrimary },
  listCount: { fontSize: 12, color: C.textThird },
  deleteBtn: { padding: 6 },
  deleteText:{ fontSize: 13, color: C.textThird },
})

/* ─── Favourites Bar (shows when filter = Favourites) ─────────────────────── */
function FavouritesEmptyState() {
  return (
    <View style={fav.wrap}>
      <View style={fav.iconBox}>
        <View style={fav.hL} /><View style={fav.hR} /><View style={fav.hTip} />
      </View>
      <Text style={fav.title}>No Favourites Yet</Text>
      <Text style={fav.sub}>Tap The Bookmark Icon On Any Restaurant{'\n'}To Save It Here.</Text>
    </View>
  )
}
const fav = StyleSheet.create({
  wrap:    { paddingTop: 60, alignItems: 'center', gap: 12 },
  iconBox: { width: 60, height: 52, position: 'relative', justifyContent: 'center', alignItems: 'center' },
  hL:      { position: 'absolute', top: 0, left: 6,  width: 22, height: 22, borderRadius: 11, borderWidth: 2.5, borderColor: C.textThird, transform: [{ rotate: '-45deg' }, { translateX: 2 }] },
  hR:      { position: 'absolute', top: 0, right: 6, width: 22, height: 22, borderRadius: 11, borderWidth: 2.5, borderColor: C.textThird, transform: [{ rotate: '45deg' }, { translateX: -2 }] },
  hTip:    { position: 'absolute', bottom: 0, left: '50%', width: 0, height: 0, borderLeftWidth: 15, borderRightWidth: 15, borderTopWidth: 22, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: C.textThird, transform: [{ translateX: -15 }] },
  title:   { fontSize: 17, fontWeight: '700', color: C.textSecond },
  sub:     { fontSize: 13, color: C.textThird, textAlign: 'center', lineHeight: 20 },
})

/* ─── Restaurant Card ─────────────────────────────────────────────────────── */
function RestaurantCard({ item, index, onTimePress, onCardPress, isFav, onBookmarkPress }) {
  const timeSlots = generateTimeSlots(item.openingTime, item.closingTime)
  const rating    = parseFloat((4.2 + (index % 4) * 0.2).toFixed(1))
  const reviews   = `${((index + 1) * 1.1).toFixed(1)}k`
  const cuisine   = item.cuisine   || item.category   || item.type || ''
  const price     = item.priceRange || item.price      || ''

  return (
    <TouchableOpacity style={rc.card} activeOpacity={0.92} onPress={() => onCardPress(item)}>
      <View style={rc.imgWrap}>
        <Image source={{ uri: getThumb(item.id) }} style={rc.img} resizeMode="cover" />
        {/* Bookmark / Save button */}
        <TouchableOpacity
          style={[rc.bookmarkBtn, isFav && rc.bookmarkBtnActive]}
          onPress={() => onBookmarkPress(item)}
          activeOpacity={0.8}
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        >
          <View style={[rc.bookmarkShape, isFav && rc.bookmarkShapeActive]} />
        </TouchableOpacity>
        <View style={rc.dotsRow}>
          {[0, 1, 2].map(i => <View key={i} style={[rc.dot, i === 0 && rc.dotActive]} />)}
        </View>
      </View>

      <View style={rc.body}>
        <View style={rc.nameRow}>
          <Text style={rc.name} numberOfLines={1}>{item.name}</Text>
          {isFav && (
            <View style={rc.favBadge}>
              <Text style={rc.favBadgeText}>Saved</Text>
            </View>
          )}
        </View>

        <View style={rc.metaRow}>
          <View style={rc.starIcon} />
          <Text style={rc.metaRating}>{rating}</Text>
          <Text style={rc.metaReviews}>({reviews})</Text>
          {!!cuisine && <><Text style={rc.metaDot}>·</Text><Text style={rc.metaText}>{cuisine}</Text></>}
          {!!price   && <><Text style={rc.metaDot}>·</Text><Text style={rc.metaText}>{price}</Text></>}
        </View>

        <View style={rc.locRow}>
          <View style={rc.pinIconWrap}>
            <View style={rc.pinCircle} />
            <View style={rc.pinTail} />
          </View>
          <Text style={rc.locText} numberOfLines={1}>
            {item.location}  ·  {((index + 1) * 3.2).toFixed(1)} mi
          </Text>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={rc.slotsScroll}>
          {timeSlots.slice(0, 7).map(slot => (
            <TouchableOpacity
              key={slot}
              style={rc.slotBtn}
              activeOpacity={0.75}
              onPress={() => onTimePress(item, slot)}
            >
              <Text style={rc.slotTime}>{slot}</Text>
              <Text style={rc.slotLabel}>DINING ROOM</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    </TouchableOpacity>
  )
}
const rc = StyleSheet.create({
  card:    { backgroundColor: C.bgCard, borderRadius: 0, overflow: 'hidden', borderBottomWidth: 1, borderBottomColor: C.border, marginBottom: 0 },
  imgWrap: { height: 220, position: 'relative', backgroundColor: '#1a1a1a' },
  img:     { ...StyleSheet.absoluteFillObject },
  dotsRow: { position: 'absolute', bottom: 14, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot:     { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.35)' },
  dotActive: { backgroundColor: 'rgba(255,255,255,0.88)', width: 7 },

  // Bookmark button (top-right of image)
  bookmarkBtn:       { position: 'absolute', top: 14, right: 14, width: 38, height: 38, borderRadius: 10, backgroundColor: 'rgba(0,0,0,0.6)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', justifyContent: 'center', alignItems: 'center', zIndex: 5 },
  bookmarkBtnActive: { backgroundColor: 'rgba(240,78,55,0.22)', borderColor: 'rgba(240,78,55,0.5)' },
  bookmarkShape:     { width: 12, height: 16, backgroundColor: 'transparent', borderWidth: 2, borderColor: 'rgba(255,255,255,0.7)', borderBottomWidth: 0, borderTopLeftRadius: 2, borderTopRightRadius: 2 },
  bookmarkShapeActive: { borderColor: C.accent },

  body:    { padding: 16, gap: 10 },
  nameRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  name:    { fontSize: 26, fontWeight: '800', color: C.textPrimary, letterSpacing: -0.5, flex: 1 },

  favBadge:     { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8, backgroundColor: 'rgba(240,78,55,0.12)', borderWidth: 1, borderColor: 'rgba(240,78,55,0.3)' },
  favBadgeText: { fontSize: 11, fontWeight: '700', color: C.accent },

  metaRow:     { flexDirection: 'row', alignItems: 'center', gap: 4, flexWrap: 'wrap' },
  starIcon:    { width: 12, height: 12, backgroundColor: C.accent, borderRadius: 2, transform: [{ rotate: '45deg' }] },
  metaRating:  { fontSize: 14, color: C.accent, fontWeight: '700' },
  metaReviews: { fontSize: 13, color: C.textSecond },
  metaDot:     { fontSize: 13, color: C.textThird },
  metaText:    { fontSize: 13, color: C.textSecond },

  locRow:      { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pinIconWrap: { width: 9, height: 13, alignItems: 'center' },
  pinCircle:   { width: 8, height: 8, borderRadius: 4, borderWidth: 1.5, borderColor: C.txtSecond },
  pinTail:     { width: 0, height: 0, borderLeftWidth: 3, borderRightWidth: 3, borderTopWidth: 5, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: C.textSecond, marginTop: -1 },
  locText:     { fontSize: 13, color: C.textSecond, flex: 1 },

  slotsScroll: { gap: 4, paddingBottom: 2 },
slotBtn:     { backgroundColor: C.slotBlue, borderRadius: 0, paddingHorizontal: 9, paddingVertical: 7, alignItems: 'center', minWidth: 72 },
slotTime:    { fontSize: 12, fontWeight: '700', color: C.white },
slotLabel:   { fontSize: 8, fontWeight: '600', color: 'rgba(255,255,255,0.72)', marginTop: 2, letterSpacing: 0.2, textTransform: 'uppercase' },})

/* ─── Main Screen ─────────────────────────────────────────────────────────── */
export default function HomeScreen({ navigation }) {
  const [restaurants, setRestaurants]   = useState([])
  const [filtered, setFiltered]         = useState([])
  const [loading, setLoading]           = useState(true)
  const [refreshing, setRefreshing]     = useState(false)
  const [activeFilter, setActiveFilter] = useState('All')
  const [featuredIdx, setFeaturedIdx]   = useState(0)

  // Favourites
  const [favourites, setFavourites]     = useState([])

  // Lists
  const [lists, setLists]               = useState([])
  const [listModal, setListModal]       = useState(false)
  const [listsBrowser, setListsBrowser] = useState(false)
  const [activeRestaurant, setActiveRestaurant] = useState(null)

  const [toastMsg, setToastMsg]         = useState('')
  const [toastVisible, setToastVisible] = useState(false)
  const toastTimer = useRef(null)
  const [currentUserId, setCurrentUserId] = useState(null)
  const toastIndex = useRef(0)
  const listRef    = useRef(null)

  // Load persisted data on mount
  useEffect(() => {
    const init = async () => {
      const u = await getUser()
      const uid = u?.id || 'guest'
      setCurrentUserId(uid)
      const [favs, savedLists] = await Promise.all([loadFavs(uid), loadLists(uid)])
      setFavourites(favs)
      setLists(savedLists)
    }
    init()
  }, [])

  const fetchRestaurants = async () => {
    try {
      const res = await api.get('/restaurants')
      setRestaurants(res.data.restaurants)
      setFiltered(res.data.restaurants)
    } catch (err) {
      console.error('Fetch error:', err)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => { fetchRestaurants() }, [])

  // Apply filter whenever filter chip or restaurants change
  useEffect(() => {
    if (activeFilter === 'All') {
      setFiltered(restaurants)
    } else if (activeFilter === 'Favourites') {
      setFiltered(restaurants.filter(r => favourites.includes(r.id?.toString())))
    } else {
      setFiltered(restaurants)
    }
  }, [activeFilter, restaurants, favourites])

  useEffect(() => {
    const showNext = () => {
      setToastMsg(TOASTS[toastIndex.current % TOASTS.length])
      toastIndex.current += 1
      setToastVisible(true)
      toastTimer.current = setTimeout(() => {
        setToastVisible(false)
        toastTimer.current = setTimeout(showNext, 8000)
      }, 3500)
    }
    toastTimer.current = setTimeout(showNext, 5000)
    return () => clearTimeout(toastTimer.current)
  }, [])

  const handleViewRestaurants = () => {
    listRef.current?.scrollToOffset({ offset: SH * 0.5, animated: true })
  }

  const goReservation = (restaurant, time = null) => {
    navigation.navigate('Reservation', { restaurant, preSelectedTime: time })
  }

  // ── Favourite toggle ──
  const handleToggleFav = useCallback(async (id) => {
    if (!id) return
    setFavourites(prev => {
      const updated = prev.includes(id) ? prev.filter(f => f !== id) : [...prev, id]
      saveFavs(updated, currentUserId)
      return updated
    })
  }, [currentUserId])

  // ── Open bookmark modal ──
  const handleBookmarkPress = (restaurant) => {
    setActiveRestaurant(restaurant)
    setListModal(true)
  }

  // ── Add/remove from a list ──
  const handleAddToList = useCallback(async (listId, restaurantId) => {
    if (!restaurantId) return
    setLists(prev => {
      const updated = prev.map(l => {
        if (l.id !== listId) return l
        const inList = l.restaurantIds.includes(restaurantId)
        return { ...l, restaurantIds: inList ? l.restaurantIds.filter(id => id !== restaurantId) : [...l.restaurantIds, restaurantId] }
      })
      saveLists(updated, currentUserId)
      return updated
    })
  }, [currentUserId])

  // ── Create list ──
  const handleCreateList = useCallback(async (name) => {
    const newList = { id: `list_${Date.now()}`, name, restaurantIds: [] }
    setLists(prev => {
      const updated = [...prev, newList]
      saveLists(updated, currentUserId)
      return updated
    })
  }, [currentUserId])

  // ── Delete list ──
  const handleDeleteList = useCallback(async (listId) => {
    setLists(prev => {
      const updated = prev.filter(l => l.id !== listId)
      saveLists(updated, currentUserId)
      return updated
    })
  }, [currentUserId])

  if (loading) {
    return (
      <View style={s.loadingScreen}>
        <StatusBar barStyle="light-content" backgroundColor={C.bg} />
        <ActivityIndicator size="large" color={C.accent} />
        <Text style={s.loadingText}>Finding Restaurants Near You</Text>
      </View>
    )
  }

  const SNAP = SW

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <FlatList
        ref={listRef}
        data={filtered}
        keyExtractor={item => item.id.toString()}
        renderItem={({ item, index }) => (
          <RestaurantCard
            item={item}
            index={index}
            isFav={favourites.includes(item.id?.toString())}
            onTimePress={(r, slot) => goReservation(r, slot)}
            onCardPress={(r) => goReservation(r)}
            onBookmarkPress={handleBookmarkPress}
          />
        )}
        contentContainerStyle={s.list}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchRestaurants() }} tintColor={C.accent} colors={[C.accent]} />
        }
        ListEmptyComponent={
          activeFilter === 'Favourites'
            ? <FavouritesEmptyState />
            : (
              <View style={s.empty}>
                <Text style={s.emptyTitle}>No Restaurants Found</Text>
                <Text style={s.emptySub}>Try A Different Search</Text>
              </View>
            )
        }
        ListHeaderComponent={
          <>
            {/* Map */}
            <MapSection
              restaurants={restaurants}
              onMarkerPress={(r) => goReservation(r)}
              onViewPress={handleViewRestaurants}
              restaurantCount={filtered.length}
            />

            {/* Featured carousel */}
            <View style={s.featSection}>
              <ScrollView
                horizontal showsHorizontalScrollIndicator={false}
                snapToInterval={SNAP} decelerationRate="fast"
                onMomentumScrollEnd={e => setFeaturedIdx(Math.round(e.nativeEvent.contentOffset.x / SNAP))}
                contentContainerStyle={s.featScroll}
              >
                {FEATURED.map(f => (
                  <TouchableOpacity key={f.id} activeOpacity={0.88} style={[s.featCard, { width: SNAP - 32 }]}>
                    <Image source={{ uri: f.img }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                    <View style={s.featOverlay} />
                    <View style={s.featContent}>
                      <Text style={s.featLabel}>{f.label}</Text>
                      <Text style={s.featTitle}>{f.title}</Text>
                      <Text style={s.featSub} numberOfLines={2}>{f.sub}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <View style={s.dotsRow}>
                {FEATURED.map((_, i) => <View key={i} style={[s.dot, i === featuredIdx && s.dotActive]} />)}
              </View>
            </View>

            {/* Filter chips + Lists button */}
            <View style={s.filterBarWrap}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filtersWrap}>
                {FILTERS.map(f => (
                  <TouchableOpacity
                    key={f}
                    style={[s.chip, activeFilter === f && s.chipActive, f === 'Favourites' && activeFilter === f && s.chipFavActive]}
                    onPress={() => setActiveFilter(f)}
                    activeOpacity={0.75}
                  >
                    {f === 'Favourites' && (
                      <View style={s.chipHeartMini}>
                        <View style={[s.chipHL, activeFilter === f && { borderColor: C.white }]} />
                        <View style={[s.chipHR, activeFilter === f && { borderColor: C.white }]} />
                        <View style={[s.chipHTip, activeFilter === f && { borderTopColor: C.white }]} />
                      </View>
                    )}
                    <Text style={[s.chipText, activeFilter === f && s.chipTextActive]}>{f}</Text>
                    {f === 'Favourites' && favourites.length > 0 && (
                      <View style={[s.chipBadge, activeFilter === f && s.chipBadgeActive]}>
                        <Text style={[s.chipBadgeText, activeFilter === f && { color: C.accent }]}>{favourites.length}</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* Lists browser button */}
              <TouchableOpacity style={s.listsBtn} onPress={() => setListsBrowser(true)} activeOpacity={0.8}>
                <View style={s.listsBtnLines}>
                  <View style={s.listsBtnLine} />
                  <View style={[s.listsBtnLine, { width: 10 }]} />
                  <View style={[s.listsBtnLine, { width: 14 }]} />
                </View>
                {lists.length > 0 && (
                  <View style={s.listsBtnBadge}><Text style={s.listsBtnBadgeText}>{lists.length}</Text></View>
                )}
              </TouchableOpacity>
            </View>

            {/* Section title */}
            <View style={s.sectionRow}>
              <Text style={s.sectionTitle}>
                {activeFilter === 'All' ? 'All Restaurants' : activeFilter === 'Favourites' ? 'Your Favourites' : activeFilter}
              </Text>
              <Text style={s.sectionCount}>{filtered.length}</Text>
            </View>
          </>
        }
      />

      <FunnyToast msg={toastMsg} visible={toastVisible} />

      {/* Add To List Modal */}
      <AddToListModal
        visible={listModal}
        restaurant={activeRestaurant}
        lists={lists}
        favourites={favourites}
        onClose={() => setListModal(false)}
        onToggleFav={handleToggleFav}
        onAddToList={handleAddToList}
        onCreateList={handleCreateList}
      />

      {/* Lists Browser Modal */}
      <ListsBrowserModal
        visible={listsBrowser}
        lists={lists}
        restaurants={restaurants}
        onClose={() => setListsBrowser(false)}
        onOpenList={(list) => { setListsBrowser(false) }}
        onDeleteList={handleDeleteList}
      />
    </View>
  )
}

const s = StyleSheet.create({
  root:          { flex: 1, backgroundColor: C.bg },
  loadingScreen: { flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center', gap: 16 },
  loadingText:   { color: C.textSecond, fontSize: 13 },
  list:          { paddingBottom: 40 },

  featSection: { paddingTop: 16, paddingBottom: 4 },
  featScroll:  { paddingHorizontal: 16, gap: 12 },
  featCard:    { height: 200, borderRadius: 14, overflow: 'hidden', backgroundColor: C.bgCard },
  featOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.48)' },
  featContent: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 16 },
  featLabel:   { fontSize: 11, fontWeight: '700', color: C.accent, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 5 },
  featTitle:   { fontSize: 20, fontWeight: '800', color: C.white, lineHeight: 26, letterSpacing: -0.4, marginBottom: 5 },
  featSub:     { fontSize: 13, color: 'rgba(255,255,255,0.68)', lineHeight: 18 },

  dotsRow:   { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 10, marginBottom: 16 },
  dot:       { width: 5, height: 5, borderRadius: 3, backgroundColor: C.textThird },
  dotActive: { width: 16, backgroundColor: C.accent },

  // Filter bar + lists button together
  filterBarWrap: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  filtersWrap:   { paddingLeft: 16, gap: 8, paddingRight: 8, flexGrow: 1 },

  chip:          { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 99, borderWidth: 1, borderColor: C.border, backgroundColor: C.bgInput, flexDirection: 'row', alignItems: 'center', gap: 5 },
  chipActive:    { backgroundColor: C.accent, borderColor: C.accent },
  chipFavActive: { backgroundColor: C.accent, borderColor: C.accent },
  chipText:      { fontSize: 13, fontWeight: '600', color: C.textSecond },
  chipTextActive:{ color: C.white },

  // Mini heart in Favourites chip
  chipHeartMini: { width: 14, height: 12, position: 'relative' },
  chipHL:        { position: 'absolute', top: 0, left: 0,   width: 7, height: 7, borderRadius: 4, borderWidth: 1.5, borderColor: C.textSecond, transform: [{ rotate: '-45deg' }] },
  chipHR:        { position: 'absolute', top: 0, right: 0,  width: 7, height: 7, borderRadius: 4, borderWidth: 1.5, borderColor: C.textSecond, transform: [{ rotate: '45deg' }] },
  chipHTip:      { position: 'absolute', bottom: 0, left: '50%', width: 0, height: 0, borderLeftWidth: 5, borderRightWidth: 5, borderTopWidth: 7, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: C.textSecond, transform: [{ translateX: -5 }] },

  chipBadge:     { paddingHorizontal: 6, paddingVertical: 1, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.12)' },
  chipBadgeActive: { backgroundColor: 'rgba(255,255,255,0.25)' },
  chipBadgeText: { fontSize: 10, fontWeight: '700', color: C.textSecond },

  // Lists browser button (right side of filter row)
  listsBtn:       { paddingHorizontal: 14, paddingRight: 16, paddingVertical: 9, flexDirection: 'row', alignItems: 'center', gap: 6, position: 'relative' },
  listsBtnLines:  { gap: 3 },
  listsBtnLine:   { width: 16, height: 2.5, borderRadius: 1.5, backgroundColor: C.textSecond },
  listsBtnBadge:  { width: 16, height: 16, borderRadius: 8, backgroundColor: C.accent, justifyContent: 'center', alignItems: 'center', position: 'absolute', top: 4, right: 8 },
  listsBtnBadgeText: { fontSize: 9, fontWeight: '800', color: C.white },

  sectionRow:   { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 8, marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: C.textPrimary, flex: 1 },
  sectionCount: { fontSize: 13, color: C.textThird, fontWeight: '600' },

  empty:      { paddingTop: 60, alignItems: 'center', gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '600', color: C.textSecond },
  emptySub:   { fontSize: 13, color: C.textThird },
})