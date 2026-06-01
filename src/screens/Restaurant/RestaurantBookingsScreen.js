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
  bg:          '#080808',
  bgCard:      '#0f0f0f',
  bgDeep:      '#040404',
  bgInput:     '#141414',
  border:      '#1a1a1a',
  borderMid:   '#222222',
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
async function loadFloorTableIds(rId, fId)      { return storeLoad(`floor_tables_${rId}_f${fId}`, []) }
async function saveFloorTableIds(rId, fId, ids) { return storeSave(`floor_tables_${rId}_f${fId}`, ids) }
async function loadTableFloorMap(rId)           { return storeLoad(`table_floor_map_${rId}`, {}) }
async function saveTableFloorMap(rId, map)      { return storeSave(`table_floor_map_${rId}`, map) }
async function loadTableShapes(rId)     { return storeLoad(`table_shapes_${rId}`, {}) }
async function saveTableShapes(rId, sh) { return storeSave(`table_shapes_${rId}`, sh) }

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

// ─── Table Shapes ─────────────────────────────────────────────────────────────
const TABLE_SHAPES = [
  { key: 'rectangle', label: 'Rectangle', icon: '▬' },
  { key: 'square',    label: 'Square',    icon: '■' },
  { key: 'circle',    label: 'Circle',    icon: '●' },
  { key: 'triangle',  label: 'Triangle',  icon: '▲' },
]

// ─── Room Element Types (no emoji, camelCase labels) ──────────────────────────
const ROOM_ELEMENT_TYPES = [
  { type: 'entry',      label: 'Entry',       color: '#84cc16', icon: 'IN',   desc: 'Main entrance'  },
  { type: 'exit',       label: 'Exit',        color: C.red,     icon: 'OUT',  desc: 'Exit door'      },
  { type: 'kitchen',    label: 'Kitchen',     color: '#f97316', icon: 'KIT',  desc: 'Kitchen area'   },
  { type: 'concert',    label: 'Concert',     color: '#ec4899', icon: 'CNT',  desc: 'Live music'     },
  { type: 'bar',        label: 'Bar',         color: '#8b5cf6', icon: 'BAR',  desc: 'Bar counter'    },
  { type: 'reception',  label: 'Reception',   color: '#14b8a6', icon: 'REC',  desc: 'Front desk'     },
  { type: 'washroom',   label: 'Washroom',    color: '#64748b', icon: 'WC',   desc: 'Restrooms'      },
  { type: 'stage',      label: 'Stage',       color: '#a78bfa', icon: 'STG',  desc: 'Stage area'     },
  { type: 'dj',         label: 'Dj Booth',    color: '#d946ef', icon: 'DJ',   desc: 'Dj station'     },
  { type: 'lounge',     label: 'Lounge',      color: '#0ea5e9', icon: 'LNG',  desc: 'Lounge area'    },
  { type: 'parking',    label: 'Parking',     color: '#6b7280', icon: 'PKG',  desc: 'Parking zone'   },
  { type: 'outdoor',    label: 'Outdoor',     color: '#22c55e', icon: 'OUT',  desc: 'Open-air area'  },
  // ── New elements ──────────────────────────────────────────────────────────
  { type: 'stairs',     label: 'Stairs',      color: '#f59e0b', icon: 'STR',  desc: 'Staircase'      },
  { type: 'familyhall', label: 'Family Hall', color: '#3b82f6', icon: 'FAM',  desc: 'Family section' },
  { type: 'prayer',     label: 'Prayer Area', color: '#10b981', icon: 'PRY',  desc: 'Prayer room'    },
  { type: 'drivethru',  label: 'Drive-Thru',  color: '#f97316', icon: 'DRV',  desc: 'Drive-through'  },
  { type: 'rooftop',    label: 'Rooftop',     color: '#06b6d4', icon: 'TOP',  desc: 'Rooftop area'   },
  { type: 'kids',       label: 'Kids Area',   color: '#ec4899', icon: 'KID',  desc: 'Kids play zone' },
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
function SuccessModal({ visible, tableNumber, capacity, shape, floorName, onClose }) {
  const shapeInfo = TABLE_SHAPES.find(s => s.key === shape) || TABLE_SHAPES[0]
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
            {' '}has been added to{' '}
            <Text style={{ color: C.accent, fontWeight: '800' }}>{floorName}</Text>.
          </Text>
          <View style={sm.tableCard}>
            <View style={sm.tableCardLeft}>
              <Text style={sm.tableCardLabel}>Table</Text>
              <Text style={[sm.tableCardValue, { color: C.accent }]}>{tableNumber}</Text>
            </View>
            <View style={sm.tableCardMid}>
              <Text style={sm.tableCardLabel}>Shape</Text>
              <Text style={[sm.tableCardValue, { color: C.textPrimary, fontSize: 14 }]}>{shapeInfo.icon} {shapeInfo.label}</Text>
            </View>
            <View style={sm.statusBadge}>
              <View style={sm.statusDot} />
              <Text style={sm.statusText}>Available</Text>
            </View>
          </View>
          <TouchableOpacity style={pm.fullBtn} onPress={onClose} activeOpacity={0.85}>
            <Text style={pm.fullBtnText}>Done</Text>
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
          <Text style={pm.title}>{title || 'Something Went Wrong'}</Text>
          {!!message && <Text style={pm.message}>{message}</Text>}
          <View style={pm.divider} />
          <TouchableOpacity style={pm.fullBtn} onPress={onClose} activeOpacity={0.85}>
            <Text style={pm.fullBtnText}>Got It</Text>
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
          <TouchableOpacity style={[pm.fullBtn, { backgroundColor: C.amber }]} onPress={onClose} activeOpacity={0.85}>
            <Text style={pm.fullBtnText}>Ok</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  )
}

// ─── Modal Styles ─────────────────────────────────────────────────────────────
const pm = StyleSheet.create({
  overlay:     { flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', justifyContent: 'center', alignItems: 'center', padding: 28 },
  box:         { backgroundColor: C.bgCard, borderRadius: 28, width: '100%', maxWidth: 360, padding: 28, borderWidth: 1, borderColor: C.borderMid, alignItems: 'center' },
  iconRing:    { width: 68, height: 68, borderRadius: 34, borderWidth: 1.5, justifyContent: 'center', alignItems: 'center', marginBottom: 18 },
  iconInner:   { width: 46, height: 46, borderRadius: 23, justifyContent: 'center', alignItems: 'center' },
  iconSymbol:  { fontSize: 22, fontWeight: '800' },
  title:       { fontSize: 19, fontWeight: '800', color: C.textPrimary, textAlign: 'center', marginBottom: 8, letterSpacing: -0.3 },
  message:     { fontSize: 13, color: C.textSecond, textAlign: 'center', lineHeight: 20, marginBottom: 16 },
  chipsRow:    { flexDirection: 'row', flexWrap: 'wrap', gap: 7, justifyContent: 'center', marginBottom: 18 },
  chip:        { backgroundColor: 'rgba(240,237,232,0.06)', borderRadius: 99, borderWidth: 1, borderColor: 'rgba(240,237,232,0.1)', paddingHorizontal: 12, paddingVertical: 5 },
  chipText:    { fontSize: 12, fontWeight: '600', color: C.textSecond },
  divider:     { width: '100%', height: 1, backgroundColor: C.border, marginBottom: 18 },
  btnRow:      { flexDirection: 'row', gap: 10, width: '100%' },
  cancelBtn:   { flex: 1, paddingVertical: 14, borderRadius: 14, alignItems: 'center', backgroundColor: C.bgInput, borderWidth: 1, borderColor: C.border },
  cancelText:  { fontSize: 14, fontWeight: '700', color: C.textSecond },
  confirmBtn:  { flex: 1, paddingVertical: 14, borderRadius: 14, alignItems: 'center' },
  confirmText: { fontSize: 14, fontWeight: '800', color: '#ffffff' },
  fullBtn:     { width: '100%', paddingVertical: 14, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: C.accent },
  fullBtnText: { fontSize: 14, fontWeight: '800', color: '#ffffff' },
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
          <Text style={tp.triggerValue}>{value || 'Select Time'}</Text>
        </View>
        <View style={tp.arrow}><View style={tp.arrowInner} /></View>
      </TouchableOpacity>
      {open && (
        <View style={tp.panel}>
          <View style={tp.panelInner}>
            <View style={tp.col}>
              <Text style={tp.colHeader}>Hh</Text>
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
              <Text style={tp.colHeader}>Mm</Text>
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

// ─── Table Shape Renderer ─────────────────────────────────────────────────────
function TableShapeView({ shape, capacity, statusColor, statusBg, tableNumber, w, h }) {
  const sc    = { color: statusColor, bg: statusBg }
  const CHAIR = 7
  const GAP   = 5
  const chairs = []
  const count  = Math.min(capacity || 2, 12)

  if (shape === 'circle') {
    const r = (Math.max(w, h) / 2) + GAP + CHAIR / 2
    for (let i = 0; i < count; i++) {
      const angle = (2 * Math.PI * i) / count - Math.PI / 2
      chairs.push({ cx: w / 2 + r * Math.cos(angle) - CHAIR / 2, cy: h / 2 + r * Math.sin(angle) - CHAIR / 2 })
    }
  } else if (shape === 'triangle') {
    const topC = Math.ceil(count / 2); const botC = count - topC
    for (let i = 0; i < topC; i++) chairs.push({ cx: (i + 1) * (w / (topC + 1)) - CHAIR / 2, cy: -(CHAIR + GAP) })
    for (let i = 0; i < botC; i++) chairs.push({ cx: (i + 1) * (w / (botC + 1)) - CHAIR / 2, cy: h + GAP })
  } else {
    const topCount = Math.ceil(count / 2); const botCount = count - topCount
    for (let i = 0; i < topCount; i++) chairs.push({ cx: (i + 1) * (w / (topCount + 1)) - CHAIR / 2, cy: -(CHAIR + GAP) })
    for (let i = 0; i < botCount; i++) chairs.push({ cx: (i + 1) * (w / (botCount + 1)) - CHAIR / 2, cy: h + GAP })
  }

  const shapeStyle = (() => {
    if (shape === 'circle')   return { borderRadius: Math.max(w, h) }
    if (shape === 'square')   return { borderRadius: 4 }
    if (shape === 'triangle') return { width: 0, height: 0, borderLeftWidth: w / 2, borderRightWidth: w / 2, borderBottomWidth: h, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: sc.color, backgroundColor: 'transparent', borderWidth: 0 }
    return { borderRadius: 8 }
  })()

  if (shape === 'triangle') {
    return (
      <>
        {chairs.map((c, i) => <View key={i} style={{ position: 'absolute', width: CHAIR, height: CHAIR, borderRadius: CHAIR / 2, backgroundColor: sc.color, opacity: 0.7, left: c.cx, top: c.cy }} />)}
        <View style={[{ position: 'absolute', left: 0, top: 0 }, shapeStyle]} />
        <View style={{ position: 'absolute', left: 0, right: 0, top: h * 0.35, alignItems: 'center' }}>
          <Text style={{ fontSize: 9, fontWeight: '800', color: C.textPrimary }}>{tableNumber}</Text>
          <Text style={{ fontSize: 7, fontWeight: '600', color: sc.color }}>{capacity}g</Text>
        </View>
      </>
    )
  }

  return (
    <>
      {chairs.map((c, i) => <View key={i} style={{ position: 'absolute', width: CHAIR, height: CHAIR, borderRadius: CHAIR / 2, backgroundColor: sc.color, opacity: 0.7, left: c.cx, top: c.cy }} />)}
      <View style={[{ width: '100%', height: '100%', backgroundColor: sc.bg, justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 4, paddingHorizontal: 6 }, shapeStyle]}>
        <Text style={{ fontSize: 11, fontWeight: '800', color: C.textPrimary, lineHeight: 14 }}>{tableNumber}</Text>
        <Text style={{ fontSize: 8, fontWeight: '600', color: sc.color, lineHeight: 10 }}>{capacity}g</Text>
      </View>
    </>
  )
}

function getTableDims(capacity, shape) {
  const base = 52 + Math.min(capacity || 4, 8) * 3
  if (shape === 'circle')   return { w: 52, h: 52 }
  if (shape === 'square')   return { w: 52, h: 52 }
  if (shape === 'triangle') return { w: base, h: base * 0.7 }
  return { w: base, h: 36 }
}

// ─── Draggable Table Node — smoother drag ─────────────────────────────────────
function DraggableTable({ table, initPos, boundsRef, onDragEnd, shape }) {
  const pan    = useRef(new Animated.ValueXY({ x: initPos.x, y: initPos.y })).current
  const posRef = useRef({ x: initPos.x, y: initPos.y })
  const isDragging = useRef(false)
  const sc     = TABLE_STATUS[table.status] || TABLE_STATUS.available
  const { w: tW, h: tH } = getTableDims(table.capacity, shape)

  useEffect(() => {
    if (!isDragging.current) {
      pan.setValue({ x: initPos.x, y: initPos.y })
      posRef.current = { x: initPos.x, y: initPos.y }
    }
  }, [initPos.x, initPos.y])

  const clamp = (val, min, max) => Math.max(min, Math.min(max, val))

  const panResponder = useRef(PanResponder.create({
    onStartShouldSetPanResponder:        () => true,
    onStartShouldSetPanResponderCapture: () => true,
    onMoveShouldSetPanResponder:         (_, g) => Math.abs(g.dx) > 2 || Math.abs(g.dy) > 2,
    onMoveShouldSetPanResponderCapture:  (_, g) => Math.abs(g.dx) > 2 || Math.abs(g.dy) > 2,
    onPanResponderGrant: () => {
      isDragging.current = true
      pan.stopAnimation()
      pan.setOffset({ x: posRef.current.x, y: posRef.current.y })
      pan.setValue({ x: 0, y: 0 })
    },
    onPanResponderMove: (_, g) => {
      const b = boundsRef.current
      pan.setValue({
        x: clamp(g.dx, 0, b.w - tW - 2),
        y: clamp(g.dy, 0, b.h - tH - 16),
      })
    },
    onPanResponderRelease: (_, g) => {
      const b = boundsRef.current
      const x = clamp(posRef.current.x + g.dx, 0, b.w - tW - 2)
      const y = clamp(posRef.current.y + g.dy, 0, b.h - tH - 16)
      pan.flattenOffset()
      Animated.spring(pan, {
        toValue: { x, y },
        useNativeDriver: true,
        speed: 40,
        bounciness: 3,
      }).start(() => { isDragging.current = false })
      posRef.current = { x, y }
      onDragEnd(table.id, x, y)
    },
    onPanResponderTerminate: (_, g) => {
      const b = boundsRef.current
      const x = clamp(posRef.current.x + g.dx, 0, b.w - tW - 2)
      const y = clamp(posRef.current.y + g.dy, 0, b.h - tH - 16)
      pan.flattenOffset()
      pan.setValue({ x, y })
      posRef.current = { x, y }
      isDragging.current = false
    },
    onPanResponderTerminationRequest: () => false,
  })).current

  const borderStyle = shape === 'circle'
    ? { borderRadius: tW / 2 }
    : shape === 'square'
    ? { borderRadius: 4 }
    : shape === 'triangle'
    ? { borderWidth: 0, backgroundColor: 'transparent' }
    : { borderRadius: 8 }

  return (
    <Animated.View
      style={[
        s.tableNode,
        { width: tW, height: tH, borderColor: sc.color, zIndex: 10, ...borderStyle },
        { transform: [{ translateX: pan.x }, { translateY: pan.y }] },
      ]}
      {...panResponder.panHandlers}
    >
      <TableShapeView
        shape={shape || 'rectangle'}
        capacity={table.capacity}
        statusColor={sc.color}
        statusBg={sc.bg}
        tableNumber={table.tableNumber}
        w={tW}
        h={tH}
      />
    </Animated.View>
  )
}

// ─── Draggable Room Element — smoother drag ───────────────────────────────────
function DraggableElem({ elem, boundsRef, onDragEnd, onRemove }) {
  const def    = ROOM_ELEMENT_TYPES.find(d => d.type === elem.type) || { label: elem.type, color: C.textThird, icon: '?' }
  const pan    = useRef(new Animated.ValueXY({ x: elem.x || 20, y: elem.y || 20 })).current
  const posRef = useRef({ x: elem.x || 20, y: elem.y || 20 })
  const isDragging = useRef(false)
  const ELEM_W = 116
  const ELEM_H = 40

  useEffect(() => {
    if (!isDragging.current) {
      pan.setValue({ x: elem.x || 20, y: elem.y || 20 })
      posRef.current = { x: elem.x || 20, y: elem.y || 20 }
    }
  }, [elem.x, elem.y])

  const clamp = (val, min, max) => Math.max(min, Math.min(max, val))

  const panResponder = useRef(PanResponder.create({
    onStartShouldSetPanResponder:        () => true,
    onStartShouldSetPanResponderCapture: () => true,
    onMoveShouldSetPanResponder:         (_, g) => Math.abs(g.dx) > 2 || Math.abs(g.dy) > 2,
    onMoveShouldSetPanResponderCapture:  (_, g) => Math.abs(g.dx) > 2 || Math.abs(g.dy) > 2,
    onPanResponderGrant: () => {
      isDragging.current = true
      pan.stopAnimation()
      pan.setOffset({ x: posRef.current.x, y: posRef.current.y })
      pan.setValue({ x: 0, y: 0 })
    },
    onPanResponderMove: (_, g) => {
      const b = boundsRef.current
      pan.setValue({
        x: clamp(g.dx, 0, b.w - ELEM_W),
        y: clamp(g.dy, 0, b.h - ELEM_H),
      })
    },
    onPanResponderRelease: (_, g) => {
      const b = boundsRef.current
      const x = clamp(posRef.current.x + g.dx, 0, b.w - ELEM_W)
      const y = clamp(posRef.current.y + g.dy, 0, b.h - ELEM_H)
      pan.flattenOffset()
      Animated.spring(pan, {
        toValue: { x, y },
        useNativeDriver: true,
        speed: 40,
        bounciness: 3,
      }).start(() => { isDragging.current = false })
      posRef.current = { x, y }
      onDragEnd(elem.id, x, y)
    },
    onPanResponderTerminate: (_, g) => {
      const b = boundsRef.current
      const x = clamp(posRef.current.x + g.dx, 0, b.w - ELEM_W)
      const y = clamp(posRef.current.y + g.dy, 0, b.h - ELEM_H)
      pan.flattenOffset()
      pan.setValue({ x, y })
      posRef.current = { x, y }
      isDragging.current = false
    },
    onPanResponderTerminationRequest: () => false,
  })).current

  return (
    <Animated.View
      style={[
        s.elemNode,
        { borderColor: def.color + '88', zIndex: 10 },
        { transform: [{ translateX: pan.x }, { translateY: pan.y }] },
      ]}
      {...panResponder.panHandlers}
    >
      <View style={[s.elemAccent, { backgroundColor: def.color }]} />
      <View style={[s.elemIconWrap, { backgroundColor: def.color + '22' }]}>
        <Text style={[s.elemIconText, { color: def.color }]}>{def.icon}</Text>
      </View>
      <Text style={s.elemLabel} numberOfLines={1}>{def.label}</Text>
      <TouchableOpacity style={s.elemDel} onPress={() => onRemove(elem.id)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
        <Text style={s.elemDelText}>✕</Text>
      </TouchableOpacity>
    </Animated.View>
  )
}

// ─── Floor Map Canvas ─────────────────────────────────────────────────────────
function FloorMap({ tables, restaurantId, floorId, floorName, tableShapes }) {
  const [positions, setPositions]         = useState({})
  const [roomElems, setRoomElems]         = useState([])
  const [showElemPanel, setShowElemPanel] = useState(false)
  const [mapReady, setMapReady]           = useState(false)
  const boundsRef                         = useRef({ w: 0, h: 0 })
  const MAP_HEIGHT                        = 380

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      const [pos, elems] = await Promise.all([loadPositions(restaurantId, floorId), loadRoomElems(restaurantId, floorId)])
      if (!cancelled) { setPositions(pos); setRoomElems(elems) }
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
          const { w: tW, h: tH } = getTableDims(t.capacity, tableShapes[t.id])
          const col = i % cols; const row = Math.floor(i / cols)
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
    Alert.alert('Remove Element', 'Remove this element from the floor?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => {
        setRoomElems(prev => {
          const updated = prev.filter(e => e.id !== id)
          saveRoomElems(restaurantId, floorId, updated)
          return updated
        })
      }},
    ])
  }

  return (
    <View>
      <View style={[s.mapArea, { height: MAP_HEIGHT, overflow: 'visible' }]} onLayout={onMapLayout}>
        {/* Grid */}
        <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} pointerEvents="none">
          {Array.from({ length: 8 }).map((_, i) => <View key={`h${i}`} style={[s.gridLine, s.gridLineH, { top: `${(i + 1) * 12.5}%` }]} />)}
          {Array.from({ length: 8 }).map((_, i) => <View key={`v${i}`} style={[s.gridLine, s.gridLineV, { left: `${(i + 1) * 12.5}%` }]} />)}
        </View>

        <View style={s.mapFloorLabel} pointerEvents="none">
          <Text style={s.mapFloorLabelText}>{floorName}  ·  Drag To Arrange</Text>
        </View>

        {tables.length === 0 && roomElems.length === 0 && (
          <View style={s.mapEmpty} pointerEvents="none">
            <Text style={s.mapEmptyText}>Add Tables Or Room Elements</Text>
          </View>
        )}

        {mapReady && roomElems.map(elem => (
          <DraggableElem key={elem.id} elem={elem} boundsRef={boundsRef} onDragEnd={handleElemDragEnd} onRemove={removeElem} />
        ))}

        {mapReady && tables.map(t => {
          const pos = positions[t.id] || { x: 20, y: 20 }
          return (
            <DraggableTable key={t.id} table={t} initPos={pos} boundsRef={boundsRef} onDragEnd={handleTableDragEnd} shape={tableShapes[t.id] || 'rectangle'} />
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
                style={[s.elemPickItem, { borderColor: def.color + '55', backgroundColor: def.color + '11' }]}
                onPress={() => addElem(def.type)}
              >
                <View style={[s.elemPickIconBox, { backgroundColor: def.color + '22' }]}>
                  <Text style={[s.elemPickIconText, { color: def.color }]}>{def.icon}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[s.elemPickLabel, { color: def.color }]}>{def.label}</Text>
                  <Text style={s.elemPickDesc}>{def.desc}</Text>
                </View>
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

  const addFloor    = () => { if (!newName.trim()) return; setList(prev => [...prev, { id: Date.now(), name: newName.trim() }]); setNewName('') }
  const removeFloor = (id) => {
    if (list.length <= 1) { Alert.alert('Error', 'At Least One Floor Is Required.'); return }
    Alert.alert('Remove Floor', 'Remove This Floor? Tables Assigned To It Will Be Unassigned.', [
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
            <Text style={s.modalTitle}>Add Floors</Text>
            <TouchableOpacity onPress={onClose}><Text style={s.modalCloseText}>✕</Text></TouchableOpacity>
          </View>
          <ScrollView style={s.modalBody} nestedScrollEnabled>
            {list.map((f, i) => (
              <View key={f.id} style={s.floorRow}>
                <Text style={s.floorNum}>Floor {i + 1}</Text>
                <TextInput style={s.floorNameInput} value={f.name} onChangeText={v => rename(f.id, v)} placeholderTextColor={C.textThird} selectionColor={C.accent} />
                {list.length > 1 && (
                  <TouchableOpacity style={s.floorDelBtn} onPress={() => removeFloor(f.id)}>
                    <Text style={s.floorDelBtnText}>✕</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))}
            <View style={s.floorAddRow}>
              <TextInput style={[s.floorNameInput, { flex: 1 }]} placeholder="New floor name..." placeholderTextColor={C.textThird} value={newName} onChangeText={setNewName} selectionColor={C.accent} />
              <TouchableOpacity style={s.floorAddBtn} onPress={addFloor}><Text style={s.floorAddBtnText}>+ Add</Text></TouchableOpacity>
            </View>
          </ScrollView>
          <View style={s.modalFooter}>
            <TouchableOpacity style={s.modalCancelBtn} onPress={onClose}><Text style={s.modalCancelText}>Cancel</Text></TouchableOpacity>
            <TouchableOpacity style={s.modalSaveBtn} onPress={() => { onSave(list); onClose() }}><Text style={s.modalSaveText}>Save Floors</Text></TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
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
          <Text style={s.donutLbl}>Tables</Text>
        </View>
        <View style={[StyleSheet.absoluteFill, s.donutRingWrap]} pointerEvents="none">
          {segments.map((seg, idx) => (
            <View key={seg.key} style={[s.donutRingSlice, { borderTopColor: seg.count > 0 ? seg.color : 'transparent', opacity: seg.count > 0 ? 1 : 0, transform: [{ rotate: `${idx * 120}deg` }] }]} />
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
          <Text style={s.seatsLbl}> Total Guests</Text>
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
      <View style={s.capStat}><Text style={[s.capStatNum, { color: C.green }]}>{free}</Text><Text style={s.capStatLbl}>Free Seats</Text></View>
      <View style={s.capStat}><Text style={[s.capStatNum, { color: C.red   }]}>{occ}</Text><Text style={s.capStatLbl}>Occupied</Text></View>
      <View style={s.capStat}><Text style={[s.capStatNum, { color: C.amber }]}>{res}</Text><Text style={s.capStatLbl}>Reserved</Text></View>
    </View>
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
  const [newTable, setNewTable]                   = useState({ tableNumber: '', capacity: '4', shape: 'rectangle' })
  const [saving, setSaving]                       = useState(false)
  const [tableUpdatingId, setTableUpdatingId]     = useState(null)

  const [floors, setFloors]                       = useState([{ id: 1, name: 'Ground Floor' }])
  const [activeFloor, setActiveFloor]             = useState({ id: 1, name: 'Ground Floor' })
  const [showFloorManager, setShowFloorManager]   = useState(false)
  const [mapTab, setMapTab]                       = useState('map')
  const [tableShapes, setTableShapes]             = useState({})
  const [tableFloorMap, setTableFloorMap]         = useState({})

  const [confirmModal, setConfirmModal] = useState({ visible: false, title: '', message: '', confirmText: '', confirmColor: C.accent, chips: [], iconType: 'default', onConfirm: null })
  const [successModal, setSuccessModal] = useState({ visible: false, tableNumber: '', capacity: '', shape: 'rectangle', floorName: '' })
  const [errorModal, setErrorModal]     = useState({ visible: false, title: '', message: '' })
  const [validationModal, setValidationModal] = useState({ visible: false, message: '' })

  const showConfirm    = ({ title, message, confirmText, confirmColor, chips, iconType, onConfirm }) => setConfirmModal({ visible: true, title, message, confirmText: confirmText || 'Confirm', confirmColor: confirmColor || C.accent, chips: chips || [], iconType: iconType || 'default', onConfirm })
  const hideConfirm    = () => setConfirmModal(prev => ({ ...prev, visible: false }))
  const showError      = (title, message) => setErrorModal({ visible: true, title, message })
  const hideError      = () => setErrorModal(prev => ({ ...prev, visible: false }))
  const showValidation = (message) => setValidationModal({ visible: true, message })
  const hideValidation = () => setValidationModal(prev => ({ ...prev, visible: false }))
  const showSuccess    = (tableNumber, capacity, shape, floorName) => setSuccessModal({ visible: true, tableNumber, capacity, shape, floorName })
  const hideSuccess    = () => setSuccessModal(prev => ({ ...prev, visible: false }))

  useEffect(() => {
    const fetchMyRestaurant = async () => {
      try {
        const res = await api.get('/restaurants/my/restaurants')
        const restaurants = res.data.restaurants
        if (restaurants && restaurants.length > 0) {
          const r = restaurants[0]
          setRestaurant(r); setRestaurantId(r.id)
          const [f, sh, tfMap] = await Promise.all([loadFloors(r.id), loadTableShapes(r.id), loadTableFloorMap(r.id)])
          setFloors(f); setActiveFloor(f[0]); setTableShapes(sh); setTableFloorMap(tfMap)
        }
      } catch (err) {
        console.error('Failed to fetch restaurant:', err)
        showError('Load Failed', 'Could Not Load Your Restaurant. Please Try Again.')
      } finally { setLoadingRestaurant(false) }
    }
    fetchMyRestaurant()
  }, [])

  const fetchReservations = useCallback(async () => {
    if (!restaurantId) return
    try {
      const res = await api.get(`/reservations/restaurant/${restaurantId}`)
      setReservations(res.data.reservations || [])
    } catch (err) { console.error(err) }
    finally { setRefreshing(false); setLoading(false) }
  }, [restaurantId])

  const fetchTables = useCallback(async () => {
    if (!restaurantId) return
    setLoadingTables(true)
    try {
      const res = await api.get(`/tables/restaurant/${restaurantId}`)
      setTables(res.data.tables || [])
    } catch (err) { console.error('fetchTables error:', err); setTables([]) }
    finally { setLoadingTables(false) }
  }, [restaurantId])

  useEffect(() => { if (restaurantId) fetchReservations() }, [restaurantId, fetchReservations])
  useEffect(() => { if (activeTab === 'tables' && restaurantId) fetchTables() }, [activeTab, restaurantId, fetchTables])

  const floorTables = tables.filter(t => {
    const assignedFloor = tableFloorMap[t.id]
    if (!assignedFloor) return activeFloor?.id === floors[0]?.id
    return assignedFloor === activeFloor?.id
  })

  const updateStatus = (item, newStatus) => {
    const labels    = { confirmed: 'Confirm', cancelled: 'Decline', completed: 'Complete' }
    const colors    = { confirmed: C.green,   cancelled: C.accent,  completed: C.textSecond }
    const icons     = { confirmed: 'confirm', cancelled: 'decline', completed: 'complete' }
    const guestName = item.user?.name || item.customerName || 'Guest'
    showConfirm({
      title: `${labels[newStatus] || 'Update'} Reservation?`,
      message: newStatus === 'confirmed' ? 'Guest Will Be Notified About Their Confirmation.' : newStatus === 'cancelled' ? 'This Reservation Will Be Marked As Declined. This Cannot Be Undone.' : 'Mark This Reservation As Completed.',
      confirmText: labels[newStatus] || 'Confirm',
      confirmColor: colors[newStatus] || C.accent,
      iconType:     icons[newStatus]  || 'default',
      chips: [guestName, formatDate(item.date), item.time, `${item.guests} Guests`],
      onConfirm: async () => {
        hideConfirm(); setUpdatingId(item.id)
        try {
          await api.patch(`/reservations/${item.id}/status`, { status: newStatus })
          setReservations(prev => prev.map(r => r.id === item.id ? { ...r, status: newStatus } : r))
        } catch (err) {
          showError('Update Failed', err.response?.data?.message || 'Could Not Update Reservation. Please Try Again.')
        } finally { setUpdatingId(null) }
      },
    })
  }

  const handleAddTable = async () => {
    if (!newTable.tableNumber.trim()) { showValidation('Please Enter A Table Number Or Name.'); return }
    const cap = parseInt(newTable.capacity)
    if (isNaN(cap) || cap < 1) { showValidation('Please Enter A Valid Capacity (Minimum 1 Guest).'); return }
    setSaving(true)
    const tNum = newTable.tableNumber.trim(); const tCap = String(cap); const shape = newTable.shape || 'rectangle'
    try {
      const res = await api.post(`/restaurants/${restaurantId}/tables`, { tableNumber: tNum, capacity: cap })
      const newTableId = res.data?.table?.id || res.data?.id
      const updatedShapes = { ...tableShapes, [newTableId]: shape }
      setTableShapes(updatedShapes); await saveTableShapes(restaurantId, updatedShapes)
      const updatedMap = { ...tableFloorMap, [newTableId]: activeFloor?.id }
      setTableFloorMap(updatedMap); await saveTableFloorMap(restaurantId, updatedMap)
      setNewTable({ tableNumber: '', capacity: '4', shape: 'rectangle' }); setShowAddForm(false)
      await fetchTables()
      showSuccess(tNum, tCap, shape, activeFloor?.name || 'Ground Floor')
    } catch (err) {
      showError('Table Not Added', err.response?.data?.message || 'Failed To Add Table. Please Try Again.')
    } finally { setSaving(false) }
  }

  const handleStatusChange = async (tableId, status) => {
    setTableUpdatingId(tableId)
    try {
      await api.put(`/restaurants/${restaurantId}/tables/${tableId}/status`, { status })
      setTables(prev => prev.map(t => t.id === tableId ? { ...t, status } : t))
    } catch (err) { showError('Status Update Failed', 'Could Not Update Table Status. Please Try Again.') }
    finally { setTableUpdatingId(null) }
  }

  const handleDeleteTable = (tableId) => {
    const table = tables.find(t => t.id === tableId)
    showConfirm({
      title: 'Delete Table?',
      message: table ? `Table "${table.tableNumber}" Will Be Permanently Removed.` : 'This Action Cannot Be Undone.',
      confirmText: 'Delete Table', confirmColor: C.accent, iconType: 'delete',
      chips: table ? [table.tableNumber, `${table.capacity} Guests`] : [],
      onConfirm: async () => {
        hideConfirm(); setTableUpdatingId(tableId)
        try {
          await api.delete(`/restaurants/${restaurantId}/tables/${tableId}`)
          setTables(prev => prev.filter(t => t.id !== tableId))
          const updatedShapes = { ...tableShapes }; delete updatedShapes[tableId]
          setTableShapes(updatedShapes); await saveTableShapes(restaurantId, updatedShapes)
          const updatedMap = { ...tableFloorMap }; delete updatedMap[tableId]
          setTableFloorMap(updatedMap); await saveTableFloorMap(restaurantId, updatedMap)
        } catch (err) { showError('Delete Failed', 'Could Not Delete This Table. Please Try Again.') }
        finally { setTableUpdatingId(null) }
      },
    })
  }

  const handleSaveFloors = async (updatedFloors) => {
    setFloors(updatedFloors)
    if (restaurantId) await saveFloors(restaurantId, updatedFloors)
    if (!updatedFloors.find(f => f.id === activeFloor?.id)) setActiveFloor(updatedFloors[0])
  }

  const handleTableFloorChange = async (tableId, floorId) => {
    const updatedMap = { ...tableFloorMap, [tableId]: floorId }
    setTableFloorMap(updatedMap); await saveTableFloorMap(restaurantId, updatedMap)
  }

  if (loadingRestaurant) {
    return (
      <View style={s.loadingScreen}>
        <ActivityIndicator color={C.accent} size="large" />
        <Text style={s.loadingText}>Loading Your Restaurant...</Text>
      </View>
    )
  }

  if (!restaurantId) {
    return (
      <View style={s.loadingScreen}>
        <Text style={s.emptyTitle}>No Restaurant Found</Text>
        <Text style={s.emptySub}>You Haven't Registered A Restaurant Yet.</Text>
      </View>
    )
  }

  const filtered = filter === 'all' ? reservations : reservations.filter(r => r.status === filter)
  const counts   = { all: reservations.length, pending: reservations.filter(r => r.status === 'pending').length, confirmed: reservations.filter(r => r.status === 'confirmed').length, completed: reservations.filter(r => r.status === 'completed').length }

  const renderItem = ({ item }) => {
    const st = STATUS[item.status] || STATUS.pending; const isUpdating = updatingId === item.id
    return (
      <View style={s.card}>
        <View style={s.cardTop}>
          <View style={s.guestAvatar}>
            <Text style={s.guestAvatarText}>{item.user?.name?.charAt(0)?.toUpperCase() ?? item.customerName?.charAt(0)?.toUpperCase() ?? 'G'}</Text>
          </View>
          <View style={s.cardInfo}>
            <Text style={s.guestName}>{item.user?.name || item.customerName || 'Walk-In Guest'}</Text>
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
          <Chip label={`${item.guests} Guests`} />
        </View>
        {item.status === 'pending' && (
          <View style={s.actions}>
            {isUpdating ? <ActivityIndicator color={C.accent} /> : (
              <>
                <TouchableOpacity style={s.actionConfirm} onPress={() => updateStatus(item, 'confirmed')}><Text style={s.actionConfirmText}>Confirm</Text></TouchableOpacity>
                <TouchableOpacity style={s.actionCancel} onPress={() => updateStatus(item, 'cancelled')}><Text style={s.actionCancelText}>Decline</Text></TouchableOpacity>
              </>
            )}
          </View>
        )}
        {item.status === 'confirmed' && (
          <View style={s.actions}>
            {isUpdating ? <ActivityIndicator color={C.textSecond} /> : (
              <TouchableOpacity style={s.actionComplete} onPress={() => updateStatus(item, 'completed')}><Text style={s.actionCompleteText}>Mark As Completed</Text></TouchableOpacity>
            )}
          </View>
        )}
      </View>
    )
  }

  const renderTableItem = ({ item }) => {
    const sc = TABLE_STATUS[item.status] || TABLE_STATUS.available
    const isUpdating = tableUpdatingId === item.id
    const shape = tableShapes[item.id] || 'rectangle'
    const shapeInfo = TABLE_SHAPES.find(sh => sh.key === shape) || TABLE_SHAPES[0]
    const assignedFloor = floors.find(f => f.id === tableFloorMap[item.id]) || floors[0]
    return (
      <View style={s.tableCard}>
        <View style={s.tableCardTop}>
          <View style={[s.tableNumBox, shape === 'circle' ? { borderRadius: 25 } : shape === 'triangle' ? { borderRadius: 4, backgroundColor: C.bgDeep } : shape === 'square' ? { borderRadius: 4 } : { borderRadius: 10 }, { borderWidth: 2, borderColor: sc.color + '66' }]}>
            <Text style={s.tableShapeIcon}>{shapeInfo.icon}</Text>
            <Text style={[s.tableNumText, { fontSize: 11 }]}>{item.tableNumber}</Text>
          </View>
          <View style={s.tableCardInfo}>
            <Text style={s.tableCapacity}>{item.capacity} Guests · <Text style={{ color: C.accent }}>{shapeInfo.label}</Text></Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={[s.tableStatusBadge, { backgroundColor: sc.bg, borderColor: sc.border }]}>
                <View style={[s.statusDot, { backgroundColor: sc.color }]} />
                <Text style={[s.statusText, { color: sc.color }]}>{sc.label}</Text>
              </View>
              <View style={s.floorBadge}><Text style={s.floorBadgeText}>{assignedFloor?.name || 'Ground'}</Text></View>
            </View>
          </View>
          {isUpdating ? <ActivityIndicator color={C.accent} /> : (
            <TouchableOpacity style={s.deleteBtn} onPress={() => handleDeleteTable(item.id)}>
              <Text style={s.deleteBtnText}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
        <View style={s.tableStatusRow}>
          {['available', 'reserved', 'occupied'].map(st => {
            const stc = TABLE_STATUS[st]; const active = item.status === st
            return (
              <TouchableOpacity key={st} style={[s.stBtn, active && { backgroundColor: stc.bg, borderColor: stc.border }]} onPress={() => !active && handleStatusChange(item.id, st)} disabled={isUpdating}>
                <Text style={[s.stBtnText, active && { color: stc.color }]}>{stc.label}</Text>
              </TouchableOpacity>
            )
          })}
        </View>
        <View style={s.floorAssignRow}>
          <Text style={s.floorAssignLabel}>Floor:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {floors.map(f => {
                const isActive = tableFloorMap[item.id] === f.id || (!tableFloorMap[item.id] && f.id === floors[0]?.id)
                return (
                  <TouchableOpacity key={f.id} style={[s.floorAssignBtn, isActive && s.floorAssignBtnActive]} onPress={() => handleTableFloorChange(item.id, f.id)}>
                    <Text style={[s.floorAssignBtnText, isActive && s.floorAssignBtnTextActive]}>{f.name}</Text>
                  </TouchableOpacity>
                )
              })}
            </View>
          </ScrollView>
        </View>
      </View>
    )
  }

  return (
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={0}>

      <View style={s.header}>
        <Text style={s.headerEye}>Restaurant Panel</Text>
        <Text style={s.headerTitle} numberOfLines={1}>{restaurant?.name || (activeTab === 'bookings' ? 'Bookings' : 'My Tables')}</Text>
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

      <View style={s.tabRow}>
        {['bookings', 'tables'].map(tab => (
          <TouchableOpacity key={tab} style={[s.tabBtn, activeTab === tab && s.tabBtnActive]} onPress={() => setActiveTab(tab)}>
            <Text style={[s.tabBtnText, activeTab === tab && s.tabBtnTextActive]}>{tab === 'bookings' ? 'Bookings' : 'Tables'}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {activeTab === 'bookings' && (
        <>
          <View style={s.filterRow}>
            {['all', 'pending', 'confirmed', 'completed'].map(f => (
              <TouchableOpacity key={f} style={[s.filterTab, filter === f && s.filterTabActive]} onPress={() => setFilter(f)}>
                <Text style={[s.filterTabText, filter === f && s.filterTabTextActive]}>
                  {f.charAt(0).toUpperCase() + f.slice(1)}{counts[f] > 0 ? ` (${counts[f]})` : ''}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          {loading ? (
            <View style={s.loadingScreen}><ActivityIndicator color={C.accent} /><Text style={s.loadingText}>Loading</Text></View>
          ) : filtered.length === 0 ? (
            <View style={s.empty}>
              <View style={s.emptyIconBox}><Text style={s.emptyIconText}>—</Text></View>
              <Text style={s.emptyTitle}>No Bookings</Text>
              <Text style={s.emptySub}>Pull Down To Refresh</Text>
            </View>
          ) : (
            <FlatList
              data={filtered}
              keyExtractor={item => item.id.toString()}
              renderItem={renderItem}
              contentContainerStyle={s.list}
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchReservations() }} tintColor={C.accent} colors={[C.accent]} />}
            />
          )}
        </>
      )}

      {activeTab === 'tables' && (
        <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" nestedScrollEnabled>

          <View style={s.subTabRow}>
            {[['map', 'Floor Map'], ['chart', 'Capacity']].map(([key, label]) => (
              <TouchableOpacity key={key} style={[s.subTab, mapTab === key && s.subTabActive]} onPress={() => setMapTab(key)}>
                <Text style={[s.subTabText, mapTab === key && s.subTabTextActive]}>{label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {mapTab === 'map' && (
            <View style={s.mapSection}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.floorBar} nestedScrollEnabled>
                {floors.map((f) => (
                  <TouchableOpacity key={f.id} style={[s.floorTab, activeFloor?.id === f.id && s.floorTabActive]} onPress={() => setActiveFloor(f)}>
                    <Text style={[s.floorTabText, activeFloor?.id === f.id && s.floorTabTextActive]}>{f.name}</Text>
                  </TouchableOpacity>
                ))}
                <TouchableOpacity style={s.manageFloorsBtn} onPress={() => setShowFloorManager(true)}>
                  <Text style={s.manageFloorsBtnText}>Add Floor</Text>
                </TouchableOpacity>
              </ScrollView>
              <View style={s.mapLabelRow}>
                <Text style={s.mapLabelText}>{activeFloor?.name}  ·  {floorTables.length} Table{floorTables.length !== 1 ? 's' : ''}</Text>
              </View>
              <View style={s.mapCanvas}>
                {loadingTables ? (
                  <View style={s.mapLoading}><ActivityIndicator color={C.accent} /><Text style={s.loadingText}>Loading Floor Plan...</Text></View>
                ) : activeFloor && (
                  <FloorMap tables={floorTables} restaurantId={restaurantId} floorId={activeFloor.id} floorName={activeFloor.name} tableShapes={tableShapes} />
                )}
              </View>
            </View>
          )}

          {mapTab === 'chart' && (
            <View style={s.chartSection}>
              <Text style={s.chartSectionTitle}>Capacity Overview</Text>
              <CapacityChart tables={tables} />
              <CapacityStats tables={tables} />
            </View>
          )}

          <View style={s.tableHeaderRow}>
            <View>
              <Text style={s.tableHeaderCount}>{tables.length} Tables Total</Text>
              <Text style={[s.tableHeaderCount, { color: C.accent, fontSize: 11 }]}>{floorTables.length} On {activeFloor?.name}</Text>
            </View>
            <TouchableOpacity style={s.addTableBtn} onPress={() => setShowAddForm(!showAddForm)}>
              <Text style={s.addTableBtnText}>{showAddForm ? 'Cancel' : '+ Add Table'}</Text>
            </TouchableOpacity>
          </View>

          {showAddForm && (
            <View style={s.addForm}>
              <Text style={s.addFormTitle}>New Table</Text>
              <Text style={s.addFormLabel}>Table Number / Name</Text>
              <TextInput style={s.addFormInput} placeholder="e.g. T1, Vip-1, Garden-3" placeholderTextColor={C.textThird} value={newTable.tableNumber} onChangeText={v => setNewTable(p => ({ ...p, tableNumber: v }))} selectionColor={C.accent} />
              <Text style={s.addFormLabel}>Guests (Capacity)</Text>
              <TextInput style={s.addFormInput} placeholder="4" placeholderTextColor={C.textThird} keyboardType="numeric" value={newTable.capacity} onChangeText={v => setNewTable(p => ({ ...p, capacity: v }))} selectionColor={C.accent} />
              <Text style={s.addFormLabel}>Table Shape</Text>
              <View style={s.shapePicker}>
                {TABLE_SHAPES.map(sh => {
                  const active = newTable.shape === sh.key
                  return (
                    <TouchableOpacity key={sh.key} style={[s.shapePickerItem, active && s.shapePickerItemActive]} onPress={() => setNewTable(p => ({ ...p, shape: sh.key }))}>
                      <Text style={[s.shapePickerIcon, active && { color: C.accent }]}>{sh.icon}</Text>
                      <Text style={[s.shapePickerLabel, active && { color: C.accent }]}>{sh.label}</Text>
                    </TouchableOpacity>
                  )
                })}
              </View>
              <View style={s.addFormFloorRow}>
                <Text style={s.addFormLabel}>Adding To:</Text>
                <View style={[s.floorBadge, { borderColor: 'rgba(240,78,55,0.4)', backgroundColor: 'rgba(240,78,55,0.1)' }]}>
                  <Text style={[s.floorBadgeText, { color: C.accent }]}>{activeFloor?.name}</Text>
                </View>
              </View>
              <TouchableOpacity style={[s.saveTableBtn, saving && { opacity: 0.6 }]} onPress={handleAddTable} disabled={saving}>
                {saving ? <ActivityIndicator color={C.white} /> : <Text style={s.saveTableBtnText}>Save Table</Text>}
              </TouchableOpacity>
            </View>
          )}

          {loadingTables ? (
            <View style={{ padding: 40, alignItems: 'center' }}><ActivityIndicator color={C.accent} /></View>
          ) : tables.length === 0 ? (
            <View style={[s.empty, { marginVertical: 24 }]}>
              <View style={s.emptyIconBox}><Text style={s.emptyIconText}>—</Text></View>
              <Text style={s.emptyTitle}>No Tables Added Yet</Text>
              <Text style={s.emptySub}>Tap "+ Add Table" To Create One</Text>
            </View>
          ) : (
            <View style={{ paddingHorizontal: 16, paddingBottom: 60 }}>
              {tables.map(item => renderTableItem({ item }))}
            </View>
          )}
        </ScrollView>
      )}

      <FloorManagerModal visible={showFloorManager} floors={floors} restaurantId={restaurantId} onClose={() => setShowFloorManager(false)} onSave={handleSaveFloors} />

      <ConfirmModal
        visible={confirmModal.visible} title={confirmModal.title} message={confirmModal.message}
        confirmText={confirmModal.confirmText} confirmColor={confirmModal.confirmColor}
        chips={confirmModal.chips} iconType={confirmModal.iconType}
        onConfirm={confirmModal.onConfirm} onCancel={hideConfirm}
      />
      <SuccessModal visible={successModal.visible} tableNumber={successModal.tableNumber} capacity={successModal.capacity} shape={successModal.shape} floorName={successModal.floorName} onClose={hideSuccess} />
      <ErrorModal visible={errorModal.visible} title={errorModal.title} message={errorModal.message} onClose={hideError} />
      <ValidationModal visible={validationModal.visible} message={validationModal.message} onClose={hideValidation} />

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

  mapCanvas:  { backgroundColor: C.bgDeep },
  mapLoading: { height: 380, justifyContent: 'center', alignItems: 'center', gap: 10 },

  mapArea:           { height: 380, backgroundColor: C.bgDeep, position: 'relative', overflow: 'visible' },
  gridLine:          { position: 'absolute', backgroundColor: 'rgba(255,255,255,0.025)' },
  gridLineH:         { left: 0, right: 0, height: 1 },
  gridLineV:         { top: 0, bottom: 0, width: 1 },
  mapFloorLabel:     { position: 'absolute', top: 8, left: 10, zIndex: 1 },
  mapFloorLabelText: { fontSize: 10, color: 'rgba(240,78,55,0.6)', fontWeight: '600' },
  mapEmpty:          { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center' },
  mapEmptyText:      { fontSize: 13, color: 'rgba(255,255,255,0.12)' },

  tableNode: { position: 'absolute', borderWidth: 1.5, overflow: 'visible', justifyContent: 'center', alignItems: 'center', zIndex: 10 },

  // Room element node — slightly wider to fit longer labels like "Family Hall"
  elemNode:    { position: 'absolute', flexDirection: 'row', alignItems: 'center', height: 40, borderRadius: 10, borderWidth: 1.5, backgroundColor: C.bgCard, overflow: 'hidden', minWidth: 116, zIndex: 10 },
  elemAccent:  { width: 4, alignSelf: 'stretch' },
  elemIconWrap:{ width: 30, height: 30, borderRadius: 6, justifyContent: 'center', alignItems: 'center', marginLeft: 6 },
  elemIconText:{ fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  elemLabel:   { fontSize: 11, fontWeight: '600', color: C.textPrimary, flex: 1, marginLeft: 5 },
  elemDel:     { paddingHorizontal: 8, paddingVertical: 4 },
  elemDelText: { fontSize: 10, color: C.textThird },

  addElemBtn:     { position: 'absolute', bottom: 10, right: 10, zIndex: 20, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 9, borderWidth: 1, borderColor: 'rgba(240,78,55,0.35)', backgroundColor: 'rgba(240,78,55,0.1)' },
  addElemBtnText: { fontSize: 12, fontWeight: '600', color: C.accent },

  elemPanel:      { backgroundColor: C.bgCard, borderTopWidth: 1, borderColor: C.border, padding: 14 },
  elemPanelTitle: { fontSize: 11, color: C.textThird, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 10 },
  elemGrid:       { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  elemPickItem:   { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, borderWidth: 1, minWidth: '46%', flex: 1 },
  elemPickIconBox:{ width: 28, height: 28, borderRadius: 6, justifyContent: 'center', alignItems: 'center' },
  elemPickIconText:{ fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  elemPickLabel:  { fontSize: 12, fontWeight: '700' },
  elemPickDesc:   { fontSize: 10, color: C.textThird, marginTop: 1 },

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

  addForm:         { backgroundColor: C.bgCard, marginHorizontal: 16, marginBottom: 16, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: C.border },
  addFormTitle:    { fontSize: 16, fontWeight: '800', color: C.textPrimary, marginBottom: 16 },
  addFormLabel:    { fontSize: 12, fontWeight: '600', color: C.textThird, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.8 },
  addFormInput:    { backgroundColor: C.bgDeep, borderRadius: 10, borderWidth: 1, borderColor: C.border, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14, color: C.textPrimary, marginBottom: 14 },
  addFormFloorRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
  saveTableBtn:    { backgroundColor: C.accent, borderRadius: 12, paddingVertical: 13, alignItems: 'center' },
  saveTableBtnText:{ color: C.white, fontWeight: '700', fontSize: 14 },

  shapePicker:          { flexDirection: 'row', gap: 8, marginBottom: 14 },
  shapePickerItem:      { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center', borderWidth: 1, borderColor: C.border, backgroundColor: C.bgDeep, gap: 4 },
  shapePickerItemActive:{ borderColor: C.accent, backgroundColor: 'rgba(240,78,55,0.1)' },
  shapePickerIcon:      { fontSize: 18, color: C.textThird },
  shapePickerLabel:     { fontSize: 10, fontWeight: '700', color: C.textThird },

  floorBadge:     { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, backgroundColor: 'rgba(240,237,232,0.06)', borderWidth: 1, borderColor: C.border },
  floorBadgeText: { fontSize: 10, fontWeight: '600', color: C.textThird },

  floorAssignRow:           { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: C.border },
  floorAssignLabel:         { fontSize: 11, color: C.textThird, fontWeight: '600' },
  floorAssignBtn:           { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 7, borderWidth: 1, borderColor: C.border, backgroundColor: C.bgDeep },
  floorAssignBtnActive:     { borderColor: 'rgba(240,78,55,0.4)', backgroundColor: 'rgba(240,78,55,0.1)' },
  floorAssignBtnText:       { fontSize: 11, fontWeight: '600', color: C.textThird },
  floorAssignBtnTextActive: { color: C.accent },

  tableCard:        { backgroundColor: C.bgCard, borderRadius: 16, marginBottom: 12, borderWidth: 1, borderColor: C.border, padding: 16 },
  tableCardTop:     { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  tableNumBox:      { width: 50, height: 50, borderRadius: 14, backgroundColor: C.bgInput, justifyContent: 'center', alignItems: 'center', gap: 2 },
  tableShapeIcon:   { fontSize: 14, color: C.textSecond },
  tableNumText:     { fontSize: 16, fontWeight: '800', color: C.accent },
  tableCardInfo:    { flex: 1, marginLeft: 12, gap: 6 },
  tableCapacity:    { fontSize: 12, color: C.textThird },
  tableStatusBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, borderWidth: 1, alignSelf: 'flex-start' },
  deleteBtn:        { width: 34, height: 34, borderRadius: 10, backgroundColor: C.bgInput, justifyContent: 'center', alignItems: 'center' },
  deleteBtnText:    { fontSize: 13, color: C.textThird, fontWeight: '700' },
  tableStatusRow:   { flexDirection: 'row', gap: 8 },
  stBtn:            { flex: 1, paddingVertical: 8, borderRadius: 9, alignItems: 'center', borderWidth: 1, borderColor: C.border, backgroundColor: C.bgDeep },
  stBtnText:        { fontSize: 11, fontWeight: '700', color: C.textThird },

  modalOverlay:    { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', alignItems: 'center', padding: 20 },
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