import React, { useState, useEffect, useCallback, useRef } from 'react'
import {
  View, Text, FlatList, StyleSheet,
  ActivityIndicator, RefreshControl, TouchableOpacity,
  Platform, Alert, TextInput, KeyboardAvoidingView,
  ScrollView, Modal, Dimensions, PanResponder, Animated,
} from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import api from '../../services/api'

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window')

// ─── Theme ────────────────────────────────────────────────────────────────────
const C = {
  bg:          '#1a1a1a',
  bgCard:      '#242424',
  bgDeep:      '#141414',
  bgInput:     '#2a2a2a',
  border:      '#2e2e2e',
  borderMid:   '#383838',
  accent:      '#f04e37',
  white:       '#ffffff',
  textPrimary: '#f0ede8',
  textSecond:  '#8a8580',
  textThird:   '#4a4744',
  green:       '#10b981',
  amber:       '#f59e0b',
  red:         '#f04e37',
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatDate(raw) {
  if (!raw) return '—'
  const d = new Date(raw)
  if (isNaN(d)) return raw
  const dd   = String(d.getDate()).padStart(2, '0')
  const mm   = String(d.getMonth() + 1).padStart(2, '0')
  const yyyy = d.getFullYear()
  return `${dd}-${mm}-${yyyy}`
}

// ─── AsyncStorage helpers ─────────────────────────────────────────────────────
async function storeSave(key, val) {
  try { await AsyncStorage.setItem(key, JSON.stringify(val)) } catch {}
}
async function storeLoad(key, def) {
  try {
    const v = await AsyncStorage.getItem(key)
    return v ? JSON.parse(v) : def
  } catch { return def }
}
async function loadPositions(rId, fId)    { return storeLoad(`pos_${rId}_f${fId}`, {}) }
async function savePositions(rId, fId, p) { return storeSave(`pos_${rId}_f${fId}`, p) }
async function loadRoomElems(rId, fId)    { return storeLoad(`elems_${rId}_f${fId}`, []) }
async function saveRoomElems(rId, fId, e) { return storeSave(`elems_${rId}_f${fId}`, e) }
async function loadFloors(rId)            { return storeLoad(`floors_${rId}`, [{ id: 1, name: 'Ground Floor' }]) }
async function saveFloors(rId, f)         { return storeSave(`floors_${rId}`, f) }

// ─── Status configs ───────────────────────────────────────────────────────────
const STATUS = {
  pending:   { label: 'Pending',   bg: 'rgba(240,78,55,0.12)',   color: C.accent,      border: 'rgba(240,78,55,0.25)'   },
  confirmed: { label: 'Confirmed', bg: 'rgba(240,237,232,0.07)', color: C.textPrimary, border: 'rgba(240,237,232,0.15)' },
  cancelled: { label: 'Cancelled', bg: 'rgba(138,133,128,0.1)',  color: C.textSecond,  border: 'rgba(138,133,128,0.2)'  },
  completed: { label: 'Completed', bg: 'rgba(74,71,68,0.12)',    color: C.textThird,   border: 'rgba(74,71,68,0.2)'     },
  no_show:   { label: 'No Show',   bg: 'rgba(74,71,68,0.1)',     color: C.textThird,   border: 'rgba(74,71,68,0.15)'    },
}

const TABLE_STATUS = {
  available: { label: 'Available', color: C.green, bg: 'rgba(16,185,129,0.1)',  border: 'rgba(16,185,129,0.3)' },
  reserved:  { label: 'Reserved',  color: C.amber, bg: 'rgba(245,158,11,0.1)',  border: 'rgba(245,158,11,0.3)' },
  occupied:  { label: 'Occupied',  color: C.red,   bg: 'rgba(240,78,55,0.1)',   border: 'rgba(240,78,55,0.3)'  },
}

const ROOM_ELEMENT_TYPES = [
  { type: 'bar',       label: 'Bar',          color: '#8b5cf6' },
  { type: 'kitchen',   label: 'Kitchen',      color: '#f97316' },
  { type: 'counter',   label: 'Cash Counter', color: '#06b6d4' },
  { type: 'entrance',  label: 'Entrance',     color: '#84cc16' },
  { type: 'washroom',  label: 'Washroom',     color: '#64748b' },
  { type: 'stage',     label: 'Stage',        color: '#ec4899' },
  { type: 'lounge',    label: 'Lounge',       color: '#a78bfa' },
  { type: 'exit',      label: 'Exit',         color: C.red     },
  { type: 'reception', label: 'Reception',    color: '#14b8a6' },
  { type: 'dj',        label: 'DJ Booth',     color: '#d946ef' },
]

// ─── Premium Confirm Modal ─────────────────────────────────────────────────────
function ConfirmModal({ visible, title, message, confirmText, confirmColor, chips, iconType, onConfirm, onCancel }) {
  const getIconConfig = () => {
    switch (iconType) {
      case 'confirm':  return { color: C.green,      bg: 'rgba(16,185,129,0.12)',  border: 'rgba(16,185,129,0.25)',  symbol: '✓' }
      case 'decline':  return { color: C.accent,     bg: 'rgba(240,78,55,0.1)',    border: 'rgba(240,78,55,0.22)',   symbol: '✕' }
      case 'delete':   return { color: C.accent,     bg: 'rgba(240,78,55,0.1)',    border: 'rgba(240,78,55,0.22)',   symbol: '⊘' }
      case 'complete': return { color: C.textSecond, bg: 'rgba(138,133,128,0.12)', border: 'rgba(138,133,128,0.22)', symbol: '◎' }
      default:         return { color: confirmColor || C.accent, bg: (confirmColor || C.accent) + '18', border: (confirmColor || C.accent) + '40', symbol: '!' }
    }
  }
  const ic = getIconConfig()

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={pm.overlay}>
        <View style={pm.box}>
          <View style={[pm.iconRing, { borderColor: ic.border, backgroundColor: ic.bg }]}>
            <View style={[pm.iconInner, { backgroundColor: ic.bg }]}>
              <Text style={[pm.iconSymbol, { color: ic.color }]}>{ic.symbol}</Text>
            </View>
          </View>
          <Text style={pm.title}>{title}</Text>
          {!!message && <Text style={pm.message}>{message}</Text>}
          {chips && chips.length > 0 && (
            <View style={pm.chipsRow}>
              {chips.map((chip, i) => (
                <View key={i} style={pm.chip}>
                  <Text style={pm.chipText}>{chip}</Text>
                </View>
              ))}
            </View>
          )}
          <View style={pm.divider} />
          <View style={pm.btnRow}>
            <TouchableOpacity style={pm.cancelBtn} onPress={onCancel} activeOpacity={0.75}>
              <Text style={pm.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[pm.confirmBtn, { backgroundColor: confirmColor || C.accent }]}
              onPress={onConfirm}
              activeOpacity={0.85}
            >
              <Text style={pm.confirmText}>{confirmText || 'Confirm'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  )
}

// ─── Premium Success Modal ────────────────────────────────────────────────────
function SuccessModal({ visible, tableNumber, capacity, onClose }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={pm.overlay}>
        <View style={pm.box}>
          <View style={[pm.iconRing, { borderColor: 'rgba(16,185,129,0.28)', backgroundColor: 'rgba(16,185,129,0.08)' }]}>
            <View style={[pm.iconInner, { backgroundColor: 'rgba(16,185,129,0.15)' }]}>
              <Text style={[pm.iconSymbol, { color: C.green }]}>✓</Text>
            </View>
          </View>
          <Text style={pm.title}>Table Added!</Text>
          <Text style={pm.message}>
            Table{' '}
            <Text style={{ color: C.textPrimary, fontWeight: '800' }}>"{tableNumber}"</Text>
            {' '}with{' '}
            <Text style={{ color: C.textPrimary, fontWeight: '800' }}>{capacity} guests</Text>
            {' '}capacity has been created successfully.
          </Text>
          <View style={sm.tableCard}>
            <View style={sm.tableCardLeft}>
              <Text style={sm.tableCardLabel}>Table</Text>
              <Text style={[sm.tableCardValue, { color: C.accent }]}>{tableNumber}</Text>
            </View>
            <View style={sm.tableCardMid}>
              <Text style={sm.tableCardLabel}>Capacity</Text>
              <Text style={[sm.tableCardValue, { color: C.green }]}>{capacity} guests</Text>
            </View>
            <View style={sm.statusBadge}>
              <View style={sm.statusDot} />
              <Text style={sm.statusText}>Available</Text>
            </View>
          </View>
          <TouchableOpacity style={[pm.confirmBtn, { backgroundColor: C.accent, width: '100%' }]} onPress={onClose} activeOpacity={0.85}>
            <Text style={pm.confirmText}>Done</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  )
}

// ─── Premium Error Modal ──────────────────────────────────────────────────────
function ErrorModal({ visible, title, message, onClose }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={pm.overlay}>
        <View style={pm.box}>
          <View style={[pm.iconRing, { borderColor: 'rgba(240,78,55,0.28)', backgroundColor: 'rgba(240,78,55,0.08)' }]}>
            <View style={[pm.iconInner, { backgroundColor: 'rgba(240,78,55,0.15)' }]}>
              <Text style={[pm.iconSymbol, { color: C.accent }]}>!</Text>
            </View>
          </View>
          <Text style={pm.title}>{title || 'Something went wrong'}</Text>
          {!!message && <Text style={pm.message}>{message}</Text>}
          <View style={pm.divider} />
          <TouchableOpacity style={[pm.confirmBtn, { backgroundColor: C.accent, width: '100%' }]} onPress={onClose} activeOpacity={0.85}>
            <Text style={pm.confirmText}>Got it</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  )
}

// ─── Premium Validation Modal ─────────────────────────────────────────────────
function ValidationModal({ visible, message, onClose }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={pm.overlay}>
        <View style={pm.box}>
          <View style={[pm.iconRing, { borderColor: 'rgba(245,158,11,0.28)', backgroundColor: 'rgba(245,158,11,0.08)' }]}>
            <View style={[pm.iconInner, { backgroundColor: 'rgba(245,158,11,0.15)' }]}>
              <Text style={[pm.iconSymbol, { color: C.amber }]}>⚠</Text>
            </View>
          </View>
          <Text style={pm.title}>Validation Error</Text>
          {!!message && <Text style={pm.message}>{message}</Text>}
          <View style={pm.divider} />
          <TouchableOpacity style={[pm.confirmBtn, { backgroundColor: C.amber, width: '100%' }]} onPress={onClose} activeOpacity={0.85}>
            <Text style={pm.confirmText}>OK</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  )
}

// ─── Modal Styles ─────────────────────────────────────────────────────────────
const pm = StyleSheet.create({
  overlay:    { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', alignItems: 'center', padding: 28 },
  box:        { backgroundColor: C.bgCard, borderRadius: 28, width: '100%', maxWidth: 360, padding: 28, borderWidth: 1, borderColor: C.borderMid, alignItems: 'center' },
  iconRing:   { width: 68, height: 68, borderRadius: 34, borderWidth: 1.5, justifyContent: 'center', alignItems: 'center', marginBottom: 18 },
  iconInner:  { width: 46, height: 46, borderRadius: 23, justifyContent: 'center', alignItems: 'center' },
  iconSymbol: { fontSize: 22, fontWeight: '800' },
  title:      { fontSize: 19, fontWeight: '800', color: C.textPrimary, textAlign: 'center', marginBottom: 8, letterSpacing: -0.3 },
  message:    { fontSize: 13, color: C.textSecond, textAlign: 'center', lineHeight: 20, marginBottom: 16 },
  chipsRow:   { flexDirection: 'row', flexWrap: 'wrap', gap: 7, justifyContent: 'center', marginBottom: 18 },
  chip:       { backgroundColor: 'rgba(240,237,232,0.06)', borderRadius: 99, borderWidth: 1, borderColor: 'rgba(240,237,232,0.1)', paddingHorizontal: 12, paddingVertical: 5 },
  chipText:   { fontSize: 12, fontWeight: '600', color: C.textSecond },
  divider:    { width: '100%', height: 1, backgroundColor: C.border, marginBottom: 18 },
  btnRow:     { flexDirection: 'row', gap: 10, width: '100%' },
  cancelBtn:  { flex: 1, paddingVertical: 14, borderRadius: 14, alignItems: 'center', backgroundColor: C.bgInput, borderWidth: 1, borderColor: C.border },
  cancelText: { fontSize: 14, fontWeight: '700', color: C.textSecond },
  confirmBtn: { flex: 1, paddingVertical: 14, borderRadius: 14, alignItems: 'center' },
  confirmText:{ fontSize: 14, fontWeight: '800', color: C.white },
})

const sm = StyleSheet.create({
  tableCard:     { width: '100%', backgroundColor: C.bgDeep, borderRadius: 16, borderWidth: 1, borderColor: C.border, padding: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 },
  tableCardLeft: { gap: 4 },
  tableCardMid:  { gap: 4, alignItems: 'center' },
  tableCardLabel:{ fontSize: 10, color: C.textThird, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.8 },
  tableCardValue:{ fontSize: 18, fontWeight: '800' },
  statusBadge:   { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 99, backgroundColor: 'rgba(16,185,129,0.1)', borderWidth: 1, borderColor: 'rgba(16,185,129,0.28)' },
  statusDot:     { width: 5, height: 5, borderRadius: 3, backgroundColor: C.green },
  statusText:    { fontSize: 11, fontWeight: '700', color: C.green },
})

// ─── Time Picker ──────────────────────────────────────────────────────────────
const HOURS   = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'))
const MINUTES = ['00', '15', '30', '45']

function TimePicker({ value, onChange }) {
  const [open, setOpen] = useState(false)
  const parts = (value || '').split(':')
  const selH  = parts[0] || '12'
  const selM  = parts[1] || '00'
  const pick  = (h, m) => { onChange(`${h}:${m}`); setOpen(false) }

  return (
    <View>
      <TouchableOpacity style={tp.trigger} onPress={() => setOpen(v => !v)} activeOpacity={0.75}>
        <View style={tp.triggerLeft}>
          <Text style={tp.triggerLabel}>Time</Text>
          <Text style={tp.triggerValue}>{value || 'Select time'}</Text>
        </View>
        <View style={tp.arrow}><View style={tp.arrowInner} /></View>
      </TouchableOpacity>
      {open && (
        <View style={tp.panel}>
          <View style={tp.panelInner}>
            <View style={tp.col}>
              <Text style={tp.colHeader}>HH</Text>
              <ScrollView style={tp.scroll} showsVerticalScrollIndicator={false} nestedScrollEnabled>
                {HOURS.map(h => {
                  const active = h === selH
                  return (
                    <TouchableOpacity key={h} style={[tp.cell, active && tp.cellActive]} onPress={() => pick(h, selM)}>
                      <Text style={[tp.cellText, active && tp.cellTextActive]}>{h}</Text>
                    </TouchableOpacity>
                  )
                })}
              </ScrollView>
            </View>
            <View style={tp.dividerCol} />
            <View style={tp.col}>
              <Text style={tp.colHeader}>MM</Text>
              <ScrollView style={tp.scroll} showsVerticalScrollIndicator={false} nestedScrollEnabled>
                {MINUTES.map(m => {
                  const active = m === selM
                  return (
                    <TouchableOpacity key={m} style={[tp.cell, active && tp.cellActive]} onPress={() => pick(selH, m)}>
                      <Text style={[tp.cellText, active && tp.cellTextActive]}>{m}</Text>
                    </TouchableOpacity>
                  )
                })}
              </ScrollView>
            </View>
          </View>
          <View style={tp.quickRow}>
            {['12:00', '13:00', '19:00', '20:00', '21:00', '22:00'].map(slot => {
              const active = slot === value
              return (
                <TouchableOpacity key={slot} style={[tp.quickChip, active && tp.quickChipActive]} onPress={() => { onChange(slot); setOpen(false) }}>
                  <Text style={[tp.quickChipText, active && tp.quickChipTextActive]}>{slot}</Text>
                </TouchableOpacity>
              )
            })}
          </View>
        </View>
      )}
    </View>
  )
}

const tp = StyleSheet.create({
  trigger:             { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: C.bgDeep, borderRadius: 10, borderWidth: 1, borderColor: C.border, paddingHorizontal: 14, paddingVertical: 12 },
  triggerLeft:         { gap: 2 },
  triggerLabel:        { fontSize: 10, fontWeight: '600', color: C.textThird, textTransform: 'uppercase', letterSpacing: 0.8 },
  triggerValue:        { fontSize: 15, fontWeight: '700', color: C.textPrimary },
  arrow:               { width: 20, height: 20, justifyContent: 'center', alignItems: 'center' },
  arrowInner:          { width: 8, height: 8, borderRightWidth: 2, borderBottomWidth: 2, borderColor: C.textThird, transform: [{ rotate: '45deg' }], marginTop: -4 },
  panel:               { backgroundColor: C.bgCard, borderRadius: 12, borderWidth: 1, borderColor: C.borderMid, marginTop: 6, overflow: 'hidden' },
  panelInner:          { flexDirection: 'row', height: 160 },
  col:                 { flex: 1 },
  colHeader:           { textAlign: 'center', fontSize: 10, fontWeight: '700', color: C.textThird, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.border, letterSpacing: 1 },
  scroll:              { flex: 1 },
  cell:                { paddingVertical: 9, alignItems: 'center' },
  cellActive:          { backgroundColor: 'rgba(240,78,55,0.12)' },
  cellText:            { fontSize: 14, fontWeight: '500', color: C.textSecond },
  cellTextActive:      { color: C.accent, fontWeight: '800' },
  dividerCol:          { width: 1, backgroundColor: C.border },
  quickRow:            { flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: 10, borderTopWidth: 1, borderTopColor: C.border },
  quickChip:           { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 7, backgroundColor: C.bgDeep, borderWidth: 1, borderColor: C.border },
  quickChipActive:     { backgroundColor: 'rgba(240,78,55,0.12)', borderColor: 'rgba(240,78,55,0.35)' },
  quickChipText:       { fontSize: 12, fontWeight: '600', color: C.textThird },
  quickChipTextActive: { color: C.accent },
})

// ─── Chair Dots ───────────────────────────────────────────────────────────────
function ChairDots({ capacity, statusColor, tableW, tableH }) {
  const count     = Math.min(capacity || 2, 12)
  const CHAIR     = 7
  const GAP       = 5
  const topCount  = Math.ceil(count / 2)
  const sideCount = count - topCount
  const chairs    = []

  for (let i = 0; i < topCount; i++) {
    const step = tableW / (topCount + 1)
    chairs.push({ cx: step * (i + 1) - CHAIR / 2, cy: -(CHAIR + GAP) })
  }
  for (let i = 0; i < sideCount; i++) {
    const step = tableW / (sideCount + 1)
    chairs.push({ cx: step * (i + 1) - CHAIR / 2, cy: tableH + GAP })
  }

  return (
    <>
      {chairs.map((c, i) => (
        <View
          key={i}
          style={{
            position: 'absolute',
            width: CHAIR,
            height: CHAIR,
            borderRadius: CHAIR / 2,
            backgroundColor: statusColor,
            opacity: 0.7,
            left: c.cx,
            top: c.cy,
          }}
        />
      ))}
    </>
  )
}

// ─── Capacity Chart ───────────────────────────────────────────────────────────
function CapacityChart({ tables }) {
  const counts = {
    available: tables.filter(t => t.status === 'available').length,
    reserved:  tables.filter(t => t.status === 'reserved').length,
    occupied:  tables.filter(t => t.status === 'occupied').length,
  }
  const totalGuests = tables.reduce((s, t) => s + (t.capacity || 0), 0)
  const total       = tables.length || 1
  const segments    = [
    { key: 'available', color: C.green, label: 'Available', count: counts.available },
    { key: 'reserved',  color: C.amber, label: 'Reserved',  count: counts.reserved  },
    { key: 'occupied',  color: C.red,   label: 'Occupied',  count: counts.occupied  },
  ]
  return (
    <View style={s.chartWrap}>
      <View style={s.donutOuter}>
        <View style={s.donutInner}>
          <Text style={s.donutNum}>{tables.length}</Text>
          <Text style={s.donutLbl}>tables</Text>
        </View>
        <View style={[StyleSheet.absoluteFill, s.donutRingWrap]} pointerEvents="none">
          {segments.map((seg, idx) => (
            <View
              key={seg.key}
              style={[
                s.donutRingSlice,
                {
                  borderTopColor: seg.count > 0 ? seg.color : 'transparent',
                  opacity: seg.count > 0 ? 1 : 0,
                  transform: [{ rotate: `${idx * 120}deg` }],
                },
              ]}
            />
          ))}
        </View>
      </View>
      <View style={s.legend}>
        {segments.map(seg => {
          const pct = seg.count / total
          return (
            <View key={seg.key} style={s.legendRow}>
              <View style={[s.legendDot, { backgroundColor: seg.color }]} />
              <Text style={s.legendName}>{seg.label}</Text>
              <View style={s.legendBarTrack}>
                <View style={[s.legendBarFill, { flex: pct, backgroundColor: seg.color }]} />
              </View>
              <Text style={[s.legendCount, { color: seg.color }]}>{seg.count}</Text>
            </View>
          )
        })}
        <View style={s.seatsSummary}>
          <Text style={s.seatsNum}>{totalGuests}</Text>
          <Text style={s.seatsLbl}> total guests</Text>
        </View>
      </View>
    </View>
  )
}

function CapacityStats({ tables }) {
  const free = tables.filter(t => t.status === 'available').reduce((a, t) => a + (t.capacity || 0), 0)
  const occ  = tables.filter(t => t.status === 'occupied').reduce((a, t)  => a + (t.capacity || 0), 0)
  const res  = tables.filter(t => t.status === 'reserved').reduce((a, t)  => a + (t.capacity || 0), 0)
  return (
    <View style={s.capStats}>
      <View style={s.capStat}><Text style={[s.capStatNum, { color: C.green }]}>{free}</Text><Text style={s.capStatLbl}>free seats</Text></View>
      <View style={s.capStat}><Text style={[s.capStatNum, { color: C.red   }]}>{occ}</Text><Text style={s.capStatLbl}>occupied</Text></View>
      <View style={s.capStat}><Text style={[s.capStatNum, { color: C.amber }]}>{res}</Text><Text style={s.capStatLbl}>reserved</Text></View>
    </View>
  )
}

// ─── Table node dims ──────────────────────────────────────────────────────────
function getTableDims(capacity) {
  return { w: 52 + Math.min(capacity || 4, 8) * 3, h: 36 }
}

// ─── Draggable Table Node ─────────────────────────────────────────────────────
function DraggableTable({ table, initPos, boundsRef, onDragEnd }) {
  const pan    = useRef(new Animated.ValueXY({ x: initPos.x, y: initPos.y })).current
  const posRef = useRef({ x: initPos.x, y: initPos.y })
  const sc     = TABLE_STATUS[table.status] || TABLE_STATUS.available
  const { w: tW, h: tH } = getTableDims(table.capacity)

  useEffect(() => {
    pan.setValue({ x: initPos.x, y: initPos.y })
    posRef.current = { x: initPos.x, y: initPos.y }
  }, [initPos.x, initPos.y])

  const panResponder = useRef(PanResponder.create({
    onStartShouldSetPanResponder:        () => true,
    onStartShouldSetPanResponderCapture: () => true,
    onMoveShouldSetPanResponder:         () => true,
    onMoveShouldSetPanResponderCapture:  () => true,
    onPanResponderGrant: () => {
      pan.setOffset({ x: posRef.current.x, y: posRef.current.y })
      pan.setValue({ x: 0, y: 0 })
    },
    onPanResponderMove: (_, g) => {
      const b = boundsRef.current
      pan.setValue({
        x: Math.max(0, Math.min(b.w - tW - 2, g.dx)),
        y: Math.max(0, Math.min(b.h - tH - 16, g.dy)),
      })
    },
    onPanResponderRelease: (_, g) => {
      const b = boundsRef.current
      const x = Math.max(0, Math.min(b.w - tW - 2, posRef.current.x + g.dx))
      const y = Math.max(0, Math.min(b.h - tH - 16, posRef.current.y + g.dy))
      pan.flattenOffset()
      pan.setValue({ x, y })
      posRef.current = { x, y }
      onDragEnd(table.id, x, y)
    },
    onPanResponderTerminationRequest: () => false,
  })).current

  return (
    <Animated.View
      style={[
        s.tableNode,
        {
          width: tW,
          height: tH,
          borderColor: sc.color,
          transform: [{ translateX: pan.x }, { translateY: pan.y }],
        },
      ]}
      {...panResponder.panHandlers}
    >
      <ChairDots capacity={table.capacity} statusColor={sc.color} tableW={tW} tableH={tH} />
      <View style={[s.tableNodeInner, { backgroundColor: sc.bg }]}>
        <Text style={[s.tableNodeNum, { color: C.textPrimary }]}>{table.tableNumber}</Text>
        <Text style={[s.tableNodeCap, { color: sc.color }]}>{table.capacity}g</Text>
      </View>
    </Animated.View>
  )
}

// ─── Draggable Room Element ───────────────────────────────────────────────────
function DraggableElem({ elem, boundsRef, onDragEnd, onRemove }) {
  const def    = ROOM_ELEMENT_TYPES.find(d => d.type === elem.type) || { label: elem.type, color: C.textThird }
  const pan    = useRef(new Animated.ValueXY({ x: elem.x || 20, y: elem.y || 20 })).current
  const posRef = useRef({ x: elem.x || 20, y: elem.y || 20 })
  const ELEM_W = 96
  const ELEM_H = 36

  useEffect(() => {
    pan.setValue({ x: elem.x || 20, y: elem.y || 20 })
    posRef.current = { x: elem.x || 20, y: elem.y || 20 }
  }, [elem.x, elem.y])

  const panResponder = useRef(PanResponder.create({
    onStartShouldSetPanResponder:        () => true,
    onStartShouldSetPanResponderCapture: () => true,
    onMoveShouldSetPanResponder:         () => true,
    onMoveShouldSetPanResponderCapture:  () => true,
    onPanResponderGrant: () => {
      pan.setOffset({ x: posRef.current.x, y: posRef.current.y })
      pan.setValue({ x: 0, y: 0 })
    },
    onPanResponderMove: (_, g) => {
      const b = boundsRef.current
      pan.setValue({
        x: Math.max(0, Math.min(b.w - ELEM_W, g.dx)),
        y: Math.max(0, Math.min(b.h - ELEM_H, g.dy)),
      })
    },
    onPanResponderRelease: (_, g) => {
      const b = boundsRef.current
      const x = Math.max(0, Math.min(b.w - ELEM_W, posRef.current.x + g.dx))
      const y = Math.max(0, Math.min(b.h - ELEM_H, posRef.current.y + g.dy))
      pan.flattenOffset()
      pan.setValue({ x, y })
      posRef.current = { x, y }
      onDragEnd(elem.id, x, y)
    },
    onPanResponderTerminationRequest: () => false,
  })).current

  return (
    <Animated.View
      style={[
        s.elemNode,
        { borderColor: def.color, transform: [{ translateX: pan.x }, { translateY: pan.y }] },
      ]}
      {...panResponder.panHandlers}
    >
      <View style={[s.elemAccent, { backgroundColor: def.color }]} />
      <Text style={[s.elemTypeTag, { color: def.color }]}>{def.label.slice(0, 2).toUpperCase()}</Text>
      <Text style={s.elemLabel}>{def.label}</Text>
      <TouchableOpacity style={s.elemDel} onPress={() => onRemove(elem.id)}>
        <Text style={s.elemDelText}>✕</Text>
      </TouchableOpacity>
    </Animated.View>
  )
}

// ─── Floor Map Canvas ─────────────────────────────────────────────────────────
// FIX: mapArea uses fixed height (400) instead of flex:1
// FIX: nested ScrollViews use nestedScrollEnabled
function FloorMap({ tables, restaurantId, floorId, floorName }) {
  const [positions, setPositions]         = useState({})
  const [roomElems, setRoomElems]         = useState([])
  const [showElemPanel, setShowElemPanel] = useState(false)
  const [mapReady, setMapReady]           = useState(false)
  const boundsRef                         = useRef({ w: 0, h: 0 })
  const MAP_HEIGHT                        = 360

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      const [pos, elems] = await Promise.all([
        loadPositions(restaurantId, floorId),
        loadRoomElems(restaurantId, floorId),
      ])
      if (!cancelled) {
        setPositions(pos)
        setRoomElems(elems)
      }
    }
    load()
    return () => { cancelled = true }
  }, [restaurantId, floorId])

  const onMapLayout = (e) => {
    const { width, height } = e.nativeEvent.layout
    boundsRef.current = { w: width, h: height }

    setPositions(prev => {
      const updated = { ...prev }
      const cols    = Math.ceil(Math.sqrt(tables.length * 1.4)) || 1
      tables.forEach((t, i) => {
        if (!updated[t.id]) {
          const { w: tW, h: tH } = getTableDims(t.capacity)
          const col = i % cols
          const row = Math.floor(i / cols)
          updated[t.id] = {
            x: Math.max(16, Math.min(width - tW - 16,  (col + 0.5) * (width / cols) - tW / 2)),
            y: Math.max(20, Math.min(height - tH - 20, (row + 0.5) * (height / (Math.ceil(tables.length / cols))) - tH / 2)),
          }
        }
      })
      return updated
    })
    setMapReady(true)
  }

  const handleTableDragEnd = (tableId, x, y) => {
    setPositions(prev => {
      const updated = { ...prev, [tableId]: { x, y } }
      savePositions(restaurantId, floorId, updated)
      return updated
    })
  }

  const handleElemDragEnd = (elemId, x, y) => {
    setRoomElems(prev => {
      const updated = prev.map(e => e.id === elemId ? { ...e, x, y } : e)
      saveRoomElems(restaurantId, floorId, updated)
      return updated
    })
  }

  const addElem = (type) => {
    const id = `elem_${Date.now()}`
    setRoomElems(prev => {
      const updated = [...prev, { id, type, x: 30, y: 30 }]
      saveRoomElems(restaurantId, floorId, updated)
      return updated
    })
    setShowElemPanel(false)
  }

  const removeElem = (id) => {
    Alert.alert('Remove Element', 'Remove this element?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          setRoomElems(prev => {
            const updated = prev.filter(e => e.id !== id)
            saveRoomElems(restaurantId, floorId, updated)
            return updated
          })
        },
      },
    ])
  }

  return (
    <View>
      {/* FIX: Fixed height, not flex:1 */}
      <View style={[s.mapArea, { height: MAP_HEIGHT }]} onLayout={onMapLayout}>
        {/* Grid lines */}
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          {Array.from({ length: 8 }).map((_, i) => (
            <View key={`h${i}`} style={[s.gridLine, s.gridLineH, { top: `${(i + 1) * 12.5}%` }]} />
          ))}
          {Array.from({ length: 8 }).map((_, i) => (
            <View key={`v${i}`} style={[s.gridLine, s.gridLineV, { left: `${(i + 1) * 12.5}%` }]} />
          ))}
        </View>

        <View style={s.mapFloorLabel} pointerEvents="none">
          <Text style={s.mapFloorLabelText}>{floorName}  ·  drag tables</Text>
        </View>

        {tables.length === 0 && roomElems.length === 0 && (
          <View style={s.mapEmpty} pointerEvents="none">
            <Text style={s.mapEmptyText}>Add tables or room elements</Text>
          </View>
        )}

        {mapReady && roomElems.map(elem => (
          <DraggableElem
            key={elem.id}
            elem={elem}
            boundsRef={boundsRef}
            onDragEnd={handleElemDragEnd}
            onRemove={removeElem}
          />
        ))}

        {mapReady && tables.map(t => {
          const pos = positions[t.id] || { x: 20, y: 20 }
          return (
            <DraggableTable
              key={t.id}
              table={t}
              initPos={pos}
              boundsRef={boundsRef}
              onDragEnd={handleTableDragEnd}
            />
          )
        })}

        <TouchableOpacity style={s.addElemBtn} onPress={() => setShowElemPanel(v => !v)}>
          <Text style={s.addElemBtnText}>{showElemPanel ? '✕ Close' : '+ Element'}</Text>
        </TouchableOpacity>
      </View>

      {showElemPanel && (
        <View style={s.elemPanel}>
          <Text style={s.elemPanelTitle}>Add Room Element</Text>
          <View style={s.elemGrid}>
            {ROOM_ELEMENT_TYPES.map(def => (
              <TouchableOpacity
                key={def.type}
                style={[s.elemPickItem, { borderColor: def.color + '55' }]}
                onPress={() => addElem(def.type)}
              >
                <View style={[s.elemPickDot, { backgroundColor: def.color }]} />
                <Text style={s.elemPickLabel}>{def.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}
    </View>
  )
}

// ─── Floor Manager Modal ──────────────────────────────────────────────────────
function FloorManagerModal({ visible, floors, restaurantId, onClose, onSave }) {
  const [list, setList]       = useState(floors)
  const [newName, setNewName] = useState('')

  useEffect(() => { setList(floors) }, [floors])

  const addFloor = () => {
    if (!newName.trim()) return
    setList(prev => [...prev, { id: Date.now(), name: newName.trim() }])
    setNewName('')
  }

  const removeFloor = (id) => {
    if (list.length <= 1) { Alert.alert('Error', 'At least one floor is required.'); return }
    Alert.alert('Remove Floor', 'Remove this floor?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => setList(prev => prev.filter(f => f.id !== id)) },
    ])
  }

  const rename = (id, name) => setList(prev => prev.map(f => f.id === id ? { ...f, name } : f))

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={s.modalOverlay}>
        <View style={s.modalBox}>
          <View style={s.modalHeader}>
            <Text style={s.modalTitle}>Manage Floors</Text>
            <TouchableOpacity onPress={onClose}><Text style={s.modalCloseText}>✕</Text></TouchableOpacity>
          </View>
          <ScrollView style={s.modalBody} nestedScrollEnabled>
            {list.map((f, i) => (
              <View key={f.id} style={s.floorRow}>
                <Text style={s.floorNum}>Floor {i + 1}</Text>
                <TextInput
                  style={s.floorNameInput}
                  value={f.name}
                  onChangeText={v => rename(f.id, v)}
                  placeholderTextColor={C.textThird}
                  selectionColor={C.accent}
                />
                {list.length > 1 && (
                  <TouchableOpacity style={s.floorDelBtn} onPress={() => removeFloor(f.id)}>
                    <Text style={s.floorDelBtnText}>✕</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))}
            <View style={s.floorAddRow}>
              <TextInput
                style={[s.floorNameInput, { flex: 1 }]}
                placeholder="New floor name..."
                placeholderTextColor={C.textThird}
                value={newName}
                onChangeText={setNewName}
                selectionColor={C.accent}
              />
              <TouchableOpacity style={s.floorAddBtn} onPress={addFloor}>
                <Text style={s.floorAddBtnText}>+ Add</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
          <View style={s.modalFooter}>
            <TouchableOpacity style={s.modalCancelBtn} onPress={onClose}>
              <Text style={s.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.modalSaveBtn} onPress={() => { onSave(list); onClose() }}>
              <Text style={s.modalSaveText}>Save Floors</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  )
}

// ─── Small components ─────────────────────────────────────────────────────────
function Chip({ label }) {
  return <View style={s.chip}><Text style={s.chipText}>{label}</Text></View>
}

function StatBox({ label, value, accent }) {
  return (
    <View style={s.statBox}>
      <Text style={[s.statValue, accent && { color: C.accent }]}>{value}</Text>
      <Text style={s.statLabel}>{label}</Text>
    </View>
  )
}

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function RestaurantBookingsScreen() {
  const [restaurantId, setRestaurantId]           = useState(null)
  const [restaurant, setRestaurant]               = useState(null)
  const [loadingRestaurant, setLoadingRestaurant] = useState(true)
  const [reservations, setReservations]           = useState([])
  const [loading, setLoading]                     = useState(false)
  const [refreshing, setRefreshing]               = useState(false)
  const [filter, setFilter]                       = useState('all')
  const [updatingId, setUpdatingId]               = useState(null)
  const [activeTab, setActiveTab]                 = useState('bookings')
  const [tables, setTables]                       = useState([])
  const [loadingTables, setLoadingTables]         = useState(false)
  const [showAddForm, setShowAddForm]             = useState(false)
  const [newTable, setNewTable]                   = useState({ tableNumber: '', capacity: '4' })
  const [saving, setSaving]                       = useState(false)
  const [tableUpdatingId, setTableUpdatingId]     = useState(null)
  const [floors, setFloors]                       = useState([{ id: 1, name: 'Ground Floor' }])
  const [activeFloor, setActiveFloor]             = useState({ id: 1, name: 'Ground Floor' })
  const [showFloorManager, setShowFloorManager]   = useState(false)
  const [mapTab, setMapTab]                       = useState('map')

  // ── Modal states ──
  const [confirmModal, setConfirmModal] = useState({
    visible: false, title: '', message: '', confirmText: '', confirmColor: C.accent,
    chips: [], iconType: 'default', onConfirm: null,
  })
  const [successModal, setSuccessModal] = useState({ visible: false, tableNumber: '', capacity: '' })
  const [errorModal, setErrorModal]     = useState({ visible: false, title: '', message: '' })
  const [validationModal, setValidationModal] = useState({ visible: false, message: '' })

  // ── Modal helpers ──
  const showConfirm = ({ title, message, confirmText, confirmColor, chips, iconType, onConfirm }) => {
    setConfirmModal({
      visible: true, title, message,
      confirmText: confirmText || 'Confirm',
      confirmColor: confirmColor || C.accent,
      chips: chips || [],
      iconType: iconType || 'default',
      onConfirm,
    })
  }
  const hideConfirm    = () => setConfirmModal(prev => ({ ...prev, visible: false }))
  const showError      = (title, message) => setErrorModal({ visible: true, title, message })
  const hideError      = () => setErrorModal(prev => ({ ...prev, visible: false }))
  const showValidation = (message) => setValidationModal({ visible: true, message })
  const hideValidation = () => setValidationModal(prev => ({ ...prev, visible: false }))
  const showSuccess    = (tableNumber, capacity) => setSuccessModal({ visible: true, tableNumber, capacity })
  const hideSuccess    = () => setSuccessModal(prev => ({ ...prev, visible: false }))

  // ── Fetch restaurant ──
  useEffect(() => {
    const fetchMyRestaurant = async () => {
      try {
        const res = await api.get('/restaurants/my/restaurants')
        const restaurants = res.data.restaurants
        if (restaurants && restaurants.length > 0) {
          const r = restaurants[0]
          setRestaurant(r)
          setRestaurantId(r.id)
          const f = await loadFloors(r.id)
          setFloors(f)
          setActiveFloor(f[0])
        }
      } catch (err) {
        console.error('Failed to fetch restaurant:', err)
        showError('Load Failed', 'Could not load your restaurant. Please try again.')
      } finally {
        setLoadingRestaurant(false)
      }
    }
    fetchMyRestaurant()
  }, [])

  const fetchReservations = useCallback(async () => {
    if (!restaurantId) return
    try {
      const res = await api.get(`/reservations/restaurant/${restaurantId}`)
      setReservations(res.data.reservations || [])
    } catch (err) {
      console.error(err)
    } finally {
      setRefreshing(false)
      setLoading(false)
    }
  }, [restaurantId])

  const fetchTables = useCallback(async () => {
    if (!restaurantId) return
    setLoadingTables(true)
    try {
      const res = await api.get(`/tables/restaurant/${restaurantId}`)
      setTables(res.data.tables || [])
    } catch (err) {
      console.error('fetchTables error:', err)
      setTables([])
    } finally {
      setLoadingTables(false)
    }
  }, [restaurantId])

  useEffect(() => {
    if (restaurantId) fetchReservations()
  }, [restaurantId, fetchReservations])

  useEffect(() => {
    if (activeTab === 'tables' && restaurantId) fetchTables()
  }, [activeTab, restaurantId, fetchTables])

  // ── Update reservation status ──
  const updateStatus = (item, newStatus) => {
    const labels    = { confirmed: 'Confirm', cancelled: 'Decline', completed: 'Complete' }
    const colors    = { confirmed: C.green,   cancelled: C.accent,  completed: C.textSecond }
    const icons     = { confirmed: 'confirm', cancelled: 'decline', completed: 'complete' }
    const guestName = item.user?.name || item.customerName || 'Guest'

    showConfirm({
      title: `${labels[newStatus] || 'Update'} Reservation?`,
      message: newStatus === 'confirmed'
        ? 'Guest will be notified about their confirmation.'
        : newStatus === 'cancelled'
        ? 'This reservation will be marked as declined. This cannot be undone.'
        : 'Mark this reservation as completed.',
      confirmText:  labels[newStatus] || 'Confirm',
      confirmColor: colors[newStatus] || C.accent,
      iconType:     icons[newStatus]  || 'default',
      chips: [guestName, formatDate(item.date), item.time, `${item.guests} guests`],
      onConfirm: async () => {
        hideConfirm()
        setUpdatingId(item.id)
        try {
          await api.patch(`/reservations/${item.id}/status`, { status: newStatus })
          setReservations(prev => prev.map(r => r.id === item.id ? { ...r, status: newStatus } : r))
        } catch (err) {
          showError('Update Failed', err.response?.data?.message || 'Could not update reservation. Please try again.')
        } finally {
          setUpdatingId(null)
        }
      },
    })
  }

  // ── Add table ──
  const handleAddTable = async () => {
    if (!newTable.tableNumber.trim()) {
      showValidation('Please enter a table number or name.')
      return
    }
    const cap = parseInt(newTable.capacity)
    if (isNaN(cap) || cap < 1) {
      showValidation('Please enter a valid capacity (minimum 1 guest).')
      return
    }
    setSaving(true)
    const tNum = newTable.tableNumber.trim()
    const tCap = String(cap)
    try {
      await api.post(`/restaurants/${restaurantId}/tables`, { tableNumber: tNum, capacity: cap })
      setNewTable({ tableNumber: '', capacity: '4' })
      setShowAddForm(false)
      await fetchTables()
      showSuccess(tNum, tCap)
    } catch (err) {
      showError('Table Not Added', err.response?.data?.message || 'Failed to add table. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  // ── Table status change ──
  const handleStatusChange = async (tableId, status) => {
    setTableUpdatingId(tableId)
    try {
      await api.put(`/restaurants/${restaurantId}/tables/${tableId}/status`, { status })
      setTables(prev => prev.map(t => t.id === tableId ? { ...t, status } : t))
    } catch (err) {
      showError('Status Update Failed', 'Could not update table status. Please try again.')
    } finally {
      setTableUpdatingId(null)
    }
  }

  // ── Delete table ──
  const handleDeleteTable = (tableId) => {
    const table = tables.find(t => t.id === tableId)
    showConfirm({
      title: 'Delete Table?',
      message: table
        ? `Table "${table.tableNumber}" will be permanently removed.`
        : 'This action cannot be undone.',
      confirmText:  'Delete Table',
      confirmColor: C.accent,
      iconType:     'delete',
      chips: table ? [table.tableNumber, `${table.capacity} guests`] : [],
      onConfirm: async () => {
        hideConfirm()
        setTableUpdatingId(tableId)
        try {
          await api.delete(`/restaurants/${restaurantId}/tables/${tableId}`)
          setTables(prev => prev.filter(t => t.id !== tableId))
        } catch (err) {
          showError('Delete Failed', 'Could not delete this table. Please try again.')
        } finally {
          setTableUpdatingId(null)
        }
      },
    })
  }

  const handleSaveFloors = async (updatedFloors) => {
    setFloors(updatedFloors)
    if (restaurantId) await saveFloors(restaurantId, updatedFloors)
    if (!updatedFloors.find(f => f.id === activeFloor?.id)) setActiveFloor(updatedFloors[0])
  }

  // ── Loading / No restaurant ──
  if (loadingRestaurant) {
    return (
      <View style={s.loadingScreen}>
        <ActivityIndicator color={C.accent} size="large" />
        <Text style={s.loadingText}>Loading your restaurant...</Text>
      </View>
    )
  }

  if (!restaurantId) {
    return (
      <View style={s.loadingScreen}>
        <Text style={s.emptyTitle}>No Restaurant Found</Text>
        <Text style={s.emptySub}>You haven't registered a restaurant yet.</Text>
      </View>
    )
  }

  const filtered = filter === 'all' ? reservations : reservations.filter(r => r.status === filter)
  const counts   = {
    all:       reservations.length,
    pending:   reservations.filter(r => r.status === 'pending').length,
    confirmed: reservations.filter(r => r.status === 'confirmed').length,
    completed: reservations.filter(r => r.status === 'completed').length,
  }

  // ── Render reservation item ──
  const renderItem = ({ item }) => {
    const st         = STATUS[item.status] || STATUS.pending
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
            <Text style={s.guestName}>{item.user?.name || item.customerName || 'Walk-in Guest'}</Text>
            <Text style={s.guestEmail}>{item.user?.email || item.customerPhone || '—'}</Text>
          </View>
          <View style={[s.statusBadge, { backgroundColor: st.bg, borderColor: st.border }]}>
            <View style={[s.statusDot, { backgroundColor: st.color }]} />
            <Text style={[s.statusText, { color: st.color }]}>{st.label}</Text>
          </View>
        </View>
        <View style={s.divider} />
        <View style={s.detailsRow}>
          <Chip label={formatDate(item.date)} />
          <Chip label={item.time} />
          <Chip label={`${item.guests} guests`} />
        </View>
        {item.status === 'pending' && (
          <View style={s.actions}>
            {isUpdating ? <ActivityIndicator color={C.accent} /> : (
              <>
                <TouchableOpacity style={s.actionConfirm} onPress={() => updateStatus(item, 'confirmed')}>
                  <Text style={s.actionConfirmText}>Confirm</Text>
                </TouchableOpacity>
                <TouchableOpacity style={s.actionCancel} onPress={() => updateStatus(item, 'cancelled')}>
                  <Text style={s.actionCancelText}>Decline</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        )}
        {item.status === 'confirmed' && (
          <View style={s.actions}>
            {isUpdating ? <ActivityIndicator color={C.textSecond} /> : (
              <TouchableOpacity style={s.actionComplete} onPress={() => updateStatus(item, 'completed')}>
                <Text style={s.actionCompleteText}>Mark as Completed</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    )
  }

  // ── Render table item ──
  const renderTableItem = ({ item }) => {
    const sc         = TABLE_STATUS[item.status] || TABLE_STATUS.available
    const isUpdating = tableUpdatingId === item.id
    return (
      <View style={s.tableCard}>
        <View style={s.tableCardTop}>
          <View style={s.tableNumBox}>
            <Text style={s.tableNumText}>{item.tableNumber}</Text>
          </View>
          <View style={s.tableCardInfo}>
            <Text style={s.tableCapacity}>{item.capacity} guests</Text>
            <View style={[s.tableStatusBadge, { backgroundColor: sc.bg, borderColor: sc.border }]}>
              <View style={[s.statusDot, { backgroundColor: sc.color }]} />
              <Text style={[s.statusText, { color: sc.color }]}>{sc.label}</Text>
            </View>
          </View>
          {isUpdating
            ? <ActivityIndicator color={C.accent} />
            : (
              <TouchableOpacity style={s.deleteBtn} onPress={() => handleDeleteTable(item.id)}>
                <Text style={s.deleteBtnText}>✕</Text>
              </TouchableOpacity>
            )
          }
        </View>
        <View style={s.tableStatusRow}>
          {['available', 'reserved', 'occupied'].map(st => {
            const stc    = TABLE_STATUS[st]
            const active = item.status === st
            return (
              <TouchableOpacity
                key={st}
                style={[s.stBtn, active && { backgroundColor: stc.bg, borderColor: stc.border }]}
                onPress={() => !active && handleStatusChange(item.id, st)}
                disabled={isUpdating}
              >
                <Text style={[s.stBtnText, active && { color: stc.color }]}>{stc.label}</Text>
              </TouchableOpacity>
            )
          })}
        </View>
      </View>
    )
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // FIX: KeyboardAvoidingView behavior — Platform specific (was undefined before)
  // FIX: TablesPanel uses ScrollView with nestedScrollEnabled
  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <KeyboardAvoidingView
      style={s.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
    >

      {/* Header */}
      <View style={s.header}>
        <Text style={s.headerEye}>Restaurant Panel</Text>
        <Text style={s.headerTitle} numberOfLines={1}>
          {restaurant?.name || (activeTab === 'bookings' ? 'Bookings' : 'My Tables')}
        </Text>
        <View style={s.statsRow}>
          {activeTab === 'bookings' ? (
            <>
              <StatBox label="Total"     value={counts.all} />
              <StatBox label="Pending"   value={counts.pending}   accent />
              <StatBox label="Confirmed" value={counts.confirmed} />
              <StatBox label="Done"      value={counts.completed} />
            </>
          ) : (
            <>
              <StatBox label="Total"    value={tables.length} />
              <StatBox label="Free"     value={tables.filter(t => t.status === 'available').length} />
              <StatBox label="Reserved" value={tables.filter(t => t.status === 'reserved').length}  accent />
              <StatBox label="Occupied" value={tables.filter(t => t.status === 'occupied').length} />
            </>
          )}
        </View>
      </View>

      {/* Main Tabs */}
      <View style={s.tabRow}>
        {['bookings', 'tables'].map(tab => (
          <TouchableOpacity
            key={tab}
            style={[s.tabBtn, activeTab === tab && s.tabBtnActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[s.tabBtnText, activeTab === tab && s.tabBtnTextActive]}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* ── Bookings Tab ── */}
      {activeTab === 'bookings' && (
        <>
          <View style={s.filterRow}>
            {['all', 'pending', 'confirmed', 'completed'].map(f => (
              <TouchableOpacity
                key={f}
                style={[s.filterTab, filter === f && s.filterTabActive]}
                onPress={() => setFilter(f)}
              >
                <Text style={[s.filterTabText, filter === f && s.filterTabTextActive]}>
                  {f.charAt(0).toUpperCase() + f.slice(1)}{counts[f] > 0 ? ` (${counts[f]})` : ''}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {loading ? (
            <View style={s.loadingScreen}>
              <ActivityIndicator color={C.accent} />
              <Text style={s.loadingText}>Loading</Text>
            </View>
          ) : filtered.length === 0 ? (
            <View style={s.empty}>
              <View style={s.emptyIconBox}><Text style={s.emptyIconText}>—</Text></View>
              <Text style={s.emptyTitle}>No bookings</Text>
              <Text style={s.emptySub}>Pull down to refresh</Text>
            </View>
          ) : (
            <FlatList
              data={filtered}
              keyExtractor={item => item.id.toString()}
              renderItem={renderItem}
              contentContainerStyle={s.list}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => { setRefreshing(true); fetchReservations() }}
                  tintColor={C.accent}
                  colors={[C.accent]}
                />
              }
            />
          )}
        </>
      )}

      {/* ── Tables Tab ── */}
      {activeTab === 'tables' && (
        <ScrollView
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          nestedScrollEnabled
        >
          {/* Sub tabs: Map / Chart */}
          <View style={s.subTabRow}>
            {[['map', 'Floor Map'], ['chart', 'Capacity']].map(([key, label]) => (
              <TouchableOpacity
                key={key}
                style={[s.subTab, mapTab === key && s.subTabActive]}
                onPress={() => setMapTab(key)}
              >
                <Text style={[s.subTabText, mapTab === key && s.subTabTextActive]}>{label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Floor Map */}
          {mapTab === 'map' && (
            <View style={s.mapSection}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={s.floorBar}
                nestedScrollEnabled
              >
                {floors.map((f) => (
                  <TouchableOpacity
                    key={f.id}
                    style={[s.floorTab, activeFloor?.id === f.id && s.floorTabActive]}
                    onPress={() => setActiveFloor(f)}
                  >
                    <Text style={[s.floorTabText, activeFloor?.id === f.id && s.floorTabTextActive]}>
                      {f.name}
                    </Text>
                  </TouchableOpacity>
                ))}
                <TouchableOpacity style={s.manageFloorsBtn} onPress={() => setShowFloorManager(true)}>
                  <Text style={s.manageFloorsBtnText}>Manage</Text>
                </TouchableOpacity>
              </ScrollView>

              <View style={s.mapLabelRow}>
                <Text style={s.mapLabelText}>Live Floor Map  ·  {activeFloor?.name}</Text>
              </View>

              {/* FIX: mapCanvas has explicit height, no flex */}
              <View style={s.mapCanvas}>
                {loadingTables
                  ? (
                    <View style={s.mapLoading}>
                      <ActivityIndicator color={C.accent} />
                      <Text style={s.loadingText}>Loading floor plan...</Text>
                    </View>
                  )
                  : activeFloor && (
                    <FloorMap
                      tables={tables}
                      restaurantId={restaurantId}
                      floorId={activeFloor.id}
                      floorName={activeFloor.name}
                    />
                  )
                }
              </View>
            </View>
          )}

          {/* Capacity Chart */}
          {mapTab === 'chart' && (
            <View style={s.chartSection}>
              <Text style={s.chartSectionTitle}>Capacity Overview</Text>
              <CapacityChart tables={tables} />
              <CapacityStats tables={tables} />
            </View>
          )}

          {/* Table list header */}
          <View style={s.tableHeaderRow}>
            <Text style={s.tableHeaderCount}>{tables.length} tables</Text>
            <TouchableOpacity style={s.addTableBtn} onPress={() => setShowAddForm(!showAddForm)}>
              <Text style={s.addTableBtnText}>{showAddForm ? 'Cancel' : '+ Add Table'}</Text>
            </TouchableOpacity>
          </View>

          {/* Add table form */}
          {showAddForm && (
            <View style={s.addForm}>
              <Text style={s.addFormTitle}>New Table</Text>
              <Text style={s.addFormLabel}>Table Number / Name</Text>
              <TextInput
                style={s.addFormInput}
                placeholder="e.g. T1, VIP-1, Garden-3"
                placeholderTextColor={C.textThird}
                value={newTable.tableNumber}
                onChangeText={v => setNewTable(p => ({ ...p, tableNumber: v }))}
                selectionColor={C.accent}
              />
              <Text style={s.addFormLabel}>Guests (capacity)</Text>
              <TextInput
                style={s.addFormInput}
                placeholder="4"
                placeholderTextColor={C.textThird}
                keyboardType="numeric"
                value={newTable.capacity}
                onChangeText={v => setNewTable(p => ({ ...p, capacity: v }))}
                selectionColor={C.accent}
              />
              <TouchableOpacity
                style={[s.saveTableBtn, saving && { opacity: 0.6 }]}
                onPress={handleAddTable}
                disabled={saving}
              >
                {saving
                  ? <ActivityIndicator color={C.white} />
                  : <Text style={s.saveTableBtnText}>Save Table</Text>
                }
              </TouchableOpacity>
            </View>
          )}

          {/* Tables list */}
          {loadingTables ? (
            <View style={{ padding: 40, alignItems: 'center' }}>
              <ActivityIndicator color={C.accent} />
            </View>
          ) : tables.length === 0 ? (
            <View style={[s.empty, { marginVertical: 24 }]}>
              <View style={s.emptyIconBox}><Text style={s.emptyIconText}>—</Text></View>
              <Text style={s.emptyTitle}>No tables added yet</Text>
              <Text style={s.emptySub}>Tap "+ Add Table" to create one</Text>
            </View>
          ) : (
            <View style={{ paddingHorizontal: 16, paddingBottom: 60 }}>
              {tables.map(item => renderTableItem({ item }))}
            </View>
          )}
        </ScrollView>
      )}

      {/* Floor Manager Modal */}
      <FloorManagerModal
        visible={showFloorManager}
        floors={floors}
        restaurantId={restaurantId}
        onClose={() => setShowFloorManager(false)}
        onSave={handleSaveFloors}
      />

      {/* Premium Modals */}
      <ConfirmModal
        visible={confirmModal.visible}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmText={confirmModal.confirmText}
        confirmColor={confirmModal.confirmColor}
        chips={confirmModal.chips}
        iconType={confirmModal.iconType}
        onConfirm={confirmModal.onConfirm}
        onCancel={hideConfirm}
      />

      <SuccessModal
        visible={successModal.visible}
        tableNumber={successModal.tableNumber}
        capacity={successModal.capacity}
        onClose={hideSuccess}
      />

      <ErrorModal
        visible={errorModal.visible}
        title={errorModal.title}
        message={errorModal.message}
        onClose={hideError}
      />

      <ValidationModal
        visible={validationModal.visible}
        message={validationModal.message}
        onClose={hideValidation}
      />

    </KeyboardAvoidingView>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root:          { flex: 1, backgroundColor: C.bg },
  loadingScreen: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12, padding: 40 },
  loadingText:   { fontSize: 13, color: C.textThird },

  header:      { backgroundColor: C.bg, paddingTop: Platform.OS === 'ios' ? 60 : 44, paddingBottom: 20, paddingHorizontal: 24, borderBottomWidth: 1, borderBottomColor: C.border },
  headerEye:   { fontSize: 11, fontWeight: '600', color: C.accent, letterSpacing: 1.2, textTransform: 'uppercase', marginBottom: 6 },
  headerTitle: { fontSize: 26, fontWeight: '800', color: C.textPrimary, letterSpacing: -0.5, marginBottom: 16 },

  statsRow:  { flexDirection: 'row', gap: 8 },
  statBox:   { flex: 1, backgroundColor: C.bgCard, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 8, alignItems: 'center', borderWidth: 1, borderColor: C.border },
  statValue: { fontSize: 20, fontWeight: '800', color: C.textPrimary },
  statLabel: { fontSize: 10, color: C.textThird, fontWeight: '600', marginTop: 2 },

  tabRow:           { flexDirection: 'row', backgroundColor: C.bg, paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.border, gap: 8 },
  tabBtn:           { flex: 1, paddingVertical: 9, borderRadius: 99, alignItems: 'center', borderWidth: 1, borderColor: C.border, backgroundColor: C.bgCard },
  tabBtnActive:     { backgroundColor: C.accent, borderColor: C.accent },
  tabBtnText:       { fontSize: 13, fontWeight: '700', color: C.textThird },
  tabBtnTextActive: { color: C.white },

  filterRow:           { flexDirection: 'row', backgroundColor: C.bg, paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.border, gap: 6 },
  filterTab:           { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 99, borderWidth: 1, borderColor: C.border, backgroundColor: C.bgCard },
  filterTabActive:     { backgroundColor: C.accent, borderColor: C.accent },
  filterTabText:       { fontSize: 12, fontWeight: '600', color: C.textThird },
  filterTabTextActive: { color: C.white },

  list: { padding: 16, paddingBottom: 40 },

  card:            { backgroundColor: C.bgCard, borderRadius: 16, marginBottom: 12, borderWidth: 1, borderColor: C.border },
  cardTop:         { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  guestAvatar:     { width: 44, height: 44, borderRadius: 12, backgroundColor: C.bgInput, justifyContent: 'center', alignItems: 'center' },
  guestAvatarText: { fontSize: 18, fontWeight: '800', color: C.accent },
  cardInfo:        { flex: 1, gap: 3 },
  guestName:       { fontSize: 15, fontWeight: '700', color: C.textPrimary },
  guestEmail:      { fontSize: 12, color: C.textThird },
  statusBadge:     { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 99, borderWidth: 1 },
  statusDot:       { width: 5, height: 5, borderRadius: 3 },
  statusText:      { fontSize: 11, fontWeight: '700' },
  divider:         { height: 1, backgroundColor: C.border, marginHorizontal: 16 },
  detailsRow:      { flexDirection: 'row', padding: 14, gap: 8, flexWrap: 'wrap' },
  chip:            { backgroundColor: C.bgInput, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: C.border },
  chipText:        { fontSize: 12, fontWeight: '600', color: C.textSecond },

  actions:            { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingBottom: 14 },
  actionConfirm:      { flex: 1, backgroundColor: C.accent, borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  actionConfirmText:  { color: C.white, fontWeight: '700', fontSize: 13 },
  actionCancel:       { flex: 1, backgroundColor: C.bgCard, borderRadius: 10, paddingVertical: 10, alignItems: 'center', borderWidth: 1, borderColor: C.border },
  actionCancelText:   { color: C.textThird, fontWeight: '700', fontSize: 13 },
  actionComplete:     { flex: 1, backgroundColor: C.bgCard, borderRadius: 10, paddingVertical: 10, alignItems: 'center', borderWidth: 1, borderColor: C.border },
  actionCompleteText: { color: C.textSecond, fontWeight: '700', fontSize: 13 },

  subTabRow:        { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  subTab:           { flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center', borderWidth: 1, borderColor: C.border, backgroundColor: C.bgCard },
  subTabActive:     { backgroundColor: C.bgInput, borderColor: C.borderMid },
  subTabText:       { fontSize: 12, fontWeight: '600', color: C.textThird },
  subTabTextActive: { color: C.textPrimary },

  mapSection:          { marginHorizontal: 16, marginBottom: 8, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: C.border, backgroundColor: C.bgCard },
  floorBar:            { backgroundColor: C.bgDeep, borderBottomWidth: 1, borderBottomColor: C.border, paddingVertical: 8, paddingHorizontal: 10 },
  floorTab:            { paddingHorizontal: 13, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: C.border, backgroundColor: 'transparent', marginRight: 6 },
  floorTabActive:      { backgroundColor: C.bgInput, borderColor: C.borderMid },
  floorTabText:        { fontSize: 12, fontWeight: '500', color: C.textThird },
  floorTabTextActive:  { color: C.textPrimary },
  manageFloorsBtn:     { paddingHorizontal: 13, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(240,78,55,0.3)', backgroundColor: 'rgba(240,78,55,0.07)', marginRight: 8 },
  manageFloorsBtnText: { fontSize: 12, fontWeight: '600', color: C.accent },

  mapLabelRow:  { paddingHorizontal: 14, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.border },
  mapLabelText: { fontSize: 11, fontWeight: '500', color: C.textThird, letterSpacing: 0.5 },

  // FIX: mapCanvas — explicit height instead of flex-based height
  mapCanvas:  { height: 400, backgroundColor: C.bgDeep },
  mapLoading: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10 },

  // FIX: mapArea — fixed height, position relative (was flex:1 which collapses in ScrollView)
  mapArea:           { height: 400, backgroundColor: C.bgDeep, position: 'relative' },
  gridLine:          { position: 'absolute', backgroundColor: 'rgba(255,255,255,0.022)' },
  gridLineH:         { left: 0, right: 0, height: 1 },
  gridLineV:         { top: 0, bottom: 0, width: 1 },
  mapFloorLabel:     { position: 'absolute', top: 8, left: 10, zIndex: 1 },
  mapFloorLabelText: { fontSize: 10, color: 'rgba(240,78,55,0.6)', fontWeight: '600' },
  mapEmpty:          { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center' },
  mapEmptyText:      { fontSize: 13, color: 'rgba(255,255,255,0.12)' },

  tableNode: {
    position: 'absolute',
    borderRadius: 8,
    borderWidth: 1.5,
    overflow: 'visible',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tableNodeInner: {
    width: '100%',
    height: '100%',
    borderRadius: 7,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 6,
  },
  tableNodeNum: { fontSize: 11, fontWeight: '800', lineHeight: 14 },
  tableNodeCap: { fontSize: 8,  fontWeight: '600', lineHeight: 10 },

  elemNode:    { position: 'absolute', flexDirection: 'row', alignItems: 'center', height: 36, borderRadius: 8, borderWidth: 1.5, backgroundColor: C.bgCard, overflow: 'hidden', minWidth: 96 },
  elemAccent:  { width: 5, alignSelf: 'stretch' },
  elemTypeTag: { fontSize: 9, fontWeight: '800', marginHorizontal: 5, letterSpacing: 0.5 },
  elemLabel:   { fontSize: 11, fontWeight: '600', color: C.textPrimary, flex: 1 },
  elemDel:     { paddingHorizontal: 8 },
  elemDelText: { fontSize: 10, color: C.textThird },

  addElemBtn:     { position: 'absolute', bottom: 10, right: 10, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 9, borderWidth: 1, borderColor: 'rgba(240,78,55,0.35)', backgroundColor: 'rgba(240,78,55,0.1)' },
  addElemBtnText: { fontSize: 12, fontWeight: '600', color: C.accent },

  elemPanel:      { backgroundColor: C.bgCard, borderTopWidth: 1, borderColor: C.border, padding: 14 },
  elemPanelTitle: { fontSize: 11, color: C.textThird, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 10 },
  elemGrid:       { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  elemPickItem:   { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 9, borderWidth: 1, backgroundColor: C.bgDeep, minWidth: '45%' },
  elemPickDot:    { width: 8, height: 8, borderRadius: 4 },
  elemPickLabel:  { fontSize: 11, color: C.textSecond, fontWeight: '500' },

  chartSection:      { marginHorizontal: 16, marginBottom: 12, backgroundColor: C.bgCard, borderRadius: 16, borderWidth: 1, borderColor: C.border, padding: 20 },
  chartSectionTitle: { fontSize: 11, fontWeight: '600', color: C.textThird, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 14 },

  chartWrap:      { flexDirection: 'row', alignItems: 'center', gap: 20, marginBottom: 12 },
  donutOuter:     { width: 86, height: 86, borderRadius: 43, backgroundColor: C.bgInput, justifyContent: 'center', alignItems: 'center', position: 'relative', borderWidth: 6, borderColor: C.border },
  donutInner:     { width: 58, height: 58, borderRadius: 29, backgroundColor: C.bgDeep, justifyContent: 'center', alignItems: 'center', zIndex: 2 },
  donutRingWrap:  { borderRadius: 43, overflow: 'hidden' },
  donutRingSlice: { position: 'absolute', top: 0, left: 0, right: 0, height: '50%', borderTopWidth: 6, borderLeftColor: 'transparent', borderRightColor: 'transparent' },
  donutNum:       { fontSize: 20, fontWeight: '800', color: C.textPrimary, lineHeight: 24 },
  donutLbl:       { fontSize: 9, color: C.textThird },

  legend:         { flex: 1, gap: 10 },
  legendRow:      { flexDirection: 'row', alignItems: 'center', gap: 7 },
  legendDot:      { width: 7, height: 7, borderRadius: 4, flexShrink: 0 },
  legendName:     { fontSize: 11, color: C.textThird, width: 60 },
  legendBarTrack: { flex: 1, height: 4, backgroundColor: C.bgInput, borderRadius: 2, overflow: 'hidden', flexDirection: 'row' },
  legendBarFill:  { height: 4, borderRadius: 2 },
  legendCount:    { fontSize: 13, fontWeight: '700', minWidth: 18, textAlign: 'right' },
  seatsSummary:   { flexDirection: 'row', alignItems: 'baseline', marginTop: 6, paddingTop: 8, borderTopWidth: 1, borderColor: C.border },
  seatsNum:       { fontSize: 20, fontWeight: '800', color: C.accent },
  seatsLbl:       { fontSize: 11, color: C.textThird },

  capStats:   { flexDirection: 'row', gap: 8, marginTop: 4 },
  capStat:    { flex: 1, backgroundColor: C.bgDeep, borderRadius: 10, paddingVertical: 10, alignItems: 'center', borderWidth: 1, borderColor: C.border },
  capStatNum: { fontSize: 18, fontWeight: '800' },
  capStatLbl: { fontSize: 10, color: C.textThird, marginTop: 2 },

  tableHeaderRow:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14 },
  tableHeaderCount: { fontSize: 13, color: C.textThird, fontWeight: '600' },
  addTableBtn:      { backgroundColor: C.accent, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 9 },
  addTableBtnText:  { color: C.white, fontWeight: '700', fontSize: 13 },

  addForm:          { backgroundColor: C.bgCard, marginHorizontal: 16, marginBottom: 16, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: C.border },
  addFormTitle:     { fontSize: 16, fontWeight: '800', color: C.textPrimary, marginBottom: 16 },
  addFormLabel:     { fontSize: 12, fontWeight: '600', color: C.textThird, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.8 },
  addFormInput:     { backgroundColor: C.bgDeep, borderRadius: 10, borderWidth: 1, borderColor: C.border, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14, color: C.textPrimary, marginBottom: 14 },
  saveTableBtn:     { backgroundColor: C.accent, borderRadius: 12, paddingVertical: 13, alignItems: 'center' },
  saveTableBtnText: { color: C.white, fontWeight: '700', fontSize: 14 },

  tableCard:        { backgroundColor: C.bgCard, borderRadius: 16, marginBottom: 12, borderWidth: 1, borderColor: C.border, padding: 16 },
  tableCardTop:     { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  tableNumBox:      { width: 50, height: 50, borderRadius: 14, backgroundColor: C.bgInput, justifyContent: 'center', alignItems: 'center' },
  tableNumText:     { fontSize: 16, fontWeight: '800', color: C.accent },
  tableCardInfo:    { flex: 1, marginLeft: 12, gap: 6 },
  tableCapacity:    { fontSize: 12, color: C.textThird },
  tableStatusBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, borderWidth: 1, alignSelf: 'flex-start' },
  deleteBtn:        { width: 34, height: 34, borderRadius: 10, backgroundColor: C.bgInput, justifyContent: 'center', alignItems: 'center' },
  deleteBtnText:    { fontSize: 13, color: C.textThird, fontWeight: '700' },
  tableStatusRow:   { flexDirection: 'row', gap: 8 },
  stBtn:            { flex: 1, paddingVertical: 8, borderRadius: 9, alignItems: 'center', borderWidth: 1, borderColor: C.border, backgroundColor: C.bgDeep },
  stBtnText:        { fontSize: 11, fontWeight: '700', color: C.textThird },

  modalOverlay:    { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalBox:        { backgroundColor: C.bgCard, borderRadius: 20, width: '100%', maxWidth: 420, borderWidth: 1, borderColor: C.border, overflow: 'hidden' },
  modalHeader:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, borderBottomWidth: 1, borderBottomColor: C.border },
  modalTitle:      { fontSize: 17, fontWeight: '800', color: C.textPrimary },
  modalCloseText:  { fontSize: 16, color: C.textThird, padding: 4 },
  modalBody:       { padding: 20, maxHeight: 320 },

  floorRow:        { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  floorNum:        { fontSize: 12, color: C.textThird, minWidth: 54 },
  floorNameInput:  { flex: 1, backgroundColor: C.bgDeep, borderRadius: 9, borderWidth: 1, borderColor: C.border, paddingHorizontal: 12, paddingVertical: 8, fontSize: 13, color: C.textPrimary },
  floorDelBtn:     { paddingHorizontal: 10, paddingVertical: 6, backgroundColor: 'rgba(240,78,55,0.1)', borderRadius: 8, borderWidth: 1, borderColor: 'rgba(240,78,55,0.2)' },
  floorDelBtnText: { color: C.accent, fontSize: 13 },
  floorAddRow:     { flexDirection: 'row', gap: 8, marginTop: 4, paddingTop: 12, borderTopWidth: 1, borderColor: C.border },
  floorAddBtn:     { paddingHorizontal: 16, paddingVertical: 9, backgroundColor: C.accent, borderRadius: 9, justifyContent: 'center' },
  floorAddBtnText: { color: C.white, fontWeight: '700', fontSize: 13 },
  modalFooter:     { flexDirection: 'row', gap: 10, justifyContent: 'flex-end', padding: 16, borderTopWidth: 1, borderTopColor: C.border },
  modalCancelBtn:  { paddingHorizontal: 18, paddingVertical: 9, borderRadius: 10, borderWidth: 1, borderColor: C.border },
  modalCancelText: { color: C.textThird, fontSize: 13 },
  modalSaveBtn:    { paddingHorizontal: 20, paddingVertical: 9, backgroundColor: C.accent, borderRadius: 10 },
  modalSaveText:   { color: C.white, fontWeight: '700', fontSize: 13 },

  empty:         { justifyContent: 'center', alignItems: 'center', gap: 12, paddingVertical: 40 },
  emptyIconBox:  { width: 64, height: 64, borderRadius: 18, backgroundColor: C.bgCard, borderWidth: 1, borderColor: C.border, justifyContent: 'center', alignItems: 'center', marginBottom: 4 },
  emptyIconText: { fontSize: 22, fontWeight: '800', color: C.textThird },
  emptyTitle:    { fontSize: 18, fontWeight: '800', color: C.textPrimary },
  emptySub:      { fontSize: 14, color: C.textThird },
})

export { TimePicker }