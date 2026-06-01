import React, { useState, useRef } from 'react'
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert,
  KeyboardAvoidingView, Platform, ScrollView,
  Animated, Modal, FlatList, Switch, Image
} from 'react-native'
import api from '../../services/api'
import { saveAuth } from '../../store/authStore'

const C = {
  bg:          '#000000',
  bgCard:      '#111111',
  bgInput:     '#141414',
  border:      '#1e1e1e',
  borderFocus: '#f04e37',
  accent:      '#f04e37',
  white:       '#ffffff',
  textPrimary: '#f0ede8',
  textSecond:  '#8a8580',
  textThird:   '#3a3734',
  success:     '#2ecc71',
}

const LOGO = require('../../../assets/mytablelogo.png')

const TIME_SLOTS = Array.from({ length: 24 }, (_, i) => `${i.toString().padStart(2, '0')}:00`)

function TimePicker({ value, onChange, label }) {
  const [visible, setVisible] = useState(false)
  return (
    <>
      <TouchableOpacity style={s.timePicker} onPress={() => setVisible(true)} activeOpacity={0.75}>
        <Text style={s.timePickerText}>{value}</Text>
        <Text style={s.timePickerArrow}>v</Text>
      </TouchableOpacity>
      <Modal transparent animationType="fade" visible={visible} onRequestClose={() => setVisible(false)}>
        <TouchableOpacity style={s.modalOverlay} onPress={() => setVisible(false)} activeOpacity={1}>
          <View style={s.modalBox}>
            <Text style={s.modalTitle}>Select {label}</Text>
            <FlatList
              data={TIME_SLOTS}
              keyExtractor={t => t}
              style={{ maxHeight: 260 }}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[s.modalItem, item === value && s.modalItemActive]}
                  onPress={() => { onChange(item); setVisible(false) }}
                >
                  <Text style={[s.modalItemText, item === value && s.modalItemTextActive]}>{item}</Text>
                  {item === value && <Text style={s.modalCheck}>✓</Text>}
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  )
}

function Field({ label, value, onChange, placeholder, keyboardType, secureTextEntry, focusedField, setFocusedField, fieldKey }) {
  const [hideText, setHideText] = useState(secureTextEntry || false)
  return (
    <View style={s.inputBox}>
      <TextInput
        style={s.input}
        placeholder={label + ' *'}
        placeholderTextColor={C.textSecond}
        value={value}
        onChangeText={onChange}
        keyboardType={keyboardType || 'default'}
        autoCapitalize="none"
        secureTextEntry={hideText}
        onFocus={() => setFocusedField(fieldKey)}
        onBlur={() => setFocusedField(null)}
        selectionColor={C.accent}
      />
      {secureTextEntry && (
        <TouchableOpacity onPress={() => setHideText(p => !p)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <View style={s.eyeIcon}>
            <View style={s.eyeCircle} />
            {hideText && <View style={s.eyeSlash} />}
          </View>
        </TouchableOpacity>
      )}
    </View>
  )
}

function SuccessPopup({ visible, isRestaurant, onGoToLogin }) {
  const scaleAnim = useRef(new Animated.Value(0.85)).current
  const fadeAnim  = useRef(new Animated.Value(0)).current

  React.useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, tension: 80, friction: 8 }),
        Animated.timing(fadeAnim, { toValue: 1, duration: 250, useNativeDriver: true }),
      ]).start()
    }
  }, [visible])

  return (
    <Modal transparent animationType="none" visible={visible}>
      <Animated.View style={[s.successOverlay, { opacity: fadeAnim }]}>
        <Animated.View style={[s.successBox, { transform: [{ scale: scaleAnim }] }]}>
          <Image source={LOGO} style={s.successLogo} resizeMode="contain" />
          <View style={s.checkCircle}>
            <View style={s.checkMark} />
          </View>
          <Text style={s.successTitle}>
            {isRestaurant ? 'Application Submitted!' : 'Account Created!'}
          </Text>
          <Text style={s.successBody}>
            {isRestaurant
              ? "Your restaurant registration is pending admin approval. You'll be notified once it's reviewed."
              : 'Welcome to My Table! Your account is ready. Start discovering restaurants to love.'
            }
          </Text>
          <TouchableOpacity style={s.successBtn} onPress={onGoToLogin} activeOpacity={0.85}>
            <Text style={s.successBtnText}>
              {isRestaurant ? 'Back to Sign In' : 'Get Started'}
            </Text>
          </TouchableOpacity>
        </Animated.View>
      </Animated.View>
    </Modal>
  )
}

export default function SignupScreen({ navigation }) {
  const [name, setName]         = useState('')
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [phone, setPhone]       = useState('')
  const [role, setRole]         = useState('user')
  const [loading, setLoading]   = useState(false)
  const [focusedField, setFocusedField] = useState(null)
  const [showRestaurantForm, setShowRestaurantForm] = useState(false)
  const [marketing, setMarketing] = useState(false)
  const [restaurantData, setRestaurantData] = useState({
    name: '', location: '', openingTime: '12:00', closingTime: '23:00',
  })
  const [successVisible, setSuccessVisible] = useState(false)
  const [successIsRestaurant, setSuccessIsRestaurant] = useState(false)

  // ── Description blocks ──
  const [descBlocks, setDescBlocks] = useState([
    { id: 'b1', type: 'heading',   text: '' },
    { id: 'b2', type: 'paragraph', text: '' },
  ])

  const shakeAnim = useRef(new Animated.Value(0)).current

  const shake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 8,  duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -8, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 6,  duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0,  duration: 60, useNativeDriver: true }),
    ]).start()
  }

  // ── Description helpers ──
  const addBlock = (type) => {
    setDescBlocks(prev => [...prev, { id: `b${Date.now()}`, type, text: '' }])
  }

  const updateBlock = (id, text) => {
    setDescBlocks(prev => prev.map(b => b.id === id ? { ...b, text } : b))
  }

  const removeBlock = (id) => {
    setDescBlocks(prev => prev.filter(b => b.id !== id))
  }

  const getDescriptionString = () => {
    return descBlocks
      .filter(b => b.text.trim())
      .map(b => b.type === 'heading' ? `## ${b.text}` : b.text)
      .join('\n\n')
  }

  const validateEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)
  const validatePhone = (p) => /^[0-9]{10,15}$/.test(p)

  const handleSignup = async () => {
    if (!name || !email || !password || !phone) {
      shake(); return Alert.alert('Missing Fields', 'All fields are required.')
    }
    if (!validateEmail(email)) {
      shake(); return Alert.alert('Invalid Email', 'Please enter a valid email address.')
    }
    if (!validatePhone(phone)) {
      shake(); return Alert.alert('Invalid Phone', 'Enter a valid phone number (10-15 digits).')
    }
    if (password.length < 6) {
      shake(); return Alert.alert('Weak Password', 'Password must be at least 6 characters.')
    }
    if (role === 'restaurant' && !showRestaurantForm) {
      return setShowRestaurantForm(true)
    }
    if (role === 'restaurant' && (!restaurantData.name || !restaurantData.location)) {
      shake(); return Alert.alert('Missing Fields', 'Please fill restaurant name and location.')
    }
    try {
      setLoading(true)
      const payload = { name, email, password, phone, role }
      if (role === 'restaurant') {
        payload.restaurant = {
          ...restaurantData,
          description: getDescriptionString(),
        }
      }
      const res = await api.post('/auth/register', payload)
      setSuccessIsRestaurant(role === 'restaurant')
      setSuccessVisible(true)
      if (role !== 'restaurant') {
        await saveAuth(res.data.token, res.data.user)
      }
    } catch (err) {
      shake()
      Alert.alert('Signup Failed', err.response?.data?.message || 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  const handleSuccessDismiss = () => {
    setSuccessVisible(false)
    navigation.navigate('Login')
  }

  const hasPreview = descBlocks.some(b => b.text.trim())

  return (
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>

      <SuccessPopup
        visible={successVisible}
        isRestaurant={successIsRestaurant}
        onGoToLogin={handleSuccessDismiss}
      />

      <ScrollView
        contentContainerStyle={s.inner}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Back */}
        <TouchableOpacity style={s.backBtn} onPress={() => navigation.goBack()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Text style={s.backArrow}>{'<'}</Text>
        </TouchableOpacity>

        {/* Logo */}
        <Image source={LOGO} style={s.logo} resizeMode="contain" />

        {/* Heading */}
        <Text style={s.heading}>Create Account</Text>
        <Text style={s.subheading}>Enter a few details to finish creating your account.</Text>

        <Animated.View style={[s.form, { transform: [{ translateX: shakeAnim }] }]}>

          {/* Role toggle */}
          <View style={s.roleRow}>
            <TouchableOpacity
              style={[s.roleBtn, role === 'user' && s.roleBtnActive]}
              onPress={() => { setRole('user'); setShowRestaurantForm(false) }}
              activeOpacity={0.75}
            >
              <Text style={[s.roleBtnText, role === 'user' && s.roleBtnTextActive]}>Customer</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.roleBtn, role === 'restaurant' && s.roleBtnActive]}
              onPress={() => { setRole('restaurant'); setShowRestaurantForm(false) }}
              activeOpacity={0.75}
            >
              <Text style={[s.roleBtnText, role === 'restaurant' && s.roleBtnTextActive]}>Restaurant Owner</Text>
            </TouchableOpacity>
          </View>

          <Field label="First Name" fieldKey="name"     value={name}     onChange={setName}     focusedField={focusedField} setFocusedField={setFocusedField} />
          <Field label="Email"      fieldKey="email"    value={email}    onChange={setEmail}    keyboardType="email-address" focusedField={focusedField} setFocusedField={setFocusedField} />
          <Field label="Phone"      fieldKey="phone"    value={phone}    onChange={setPhone}    keyboardType="phone-pad" focusedField={focusedField} setFocusedField={setFocusedField} />
          <Field label="Password"   fieldKey="password" value={password} onChange={setPassword} secureTextEntry focusedField={focusedField} setFocusedField={setFocusedField} />

          {password.length > 0 && password.length < 6 && (
            <Text style={s.hint}>Password must be at least 6 characters.</Text>
          )}

          {/* Restaurant form */}
          {role === 'restaurant' && showRestaurantForm && (
            <View style={s.restaurantSection}>
              <Text style={s.restaurantTitle}>Restaurant Details</Text>

              <View style={s.inputBox}>
                <TextInput
                  style={s.input}
                  placeholder="Restaurant Name *"
                  placeholderTextColor={C.textSecond}
                  value={restaurantData.name}
                  onChangeText={t => setRestaurantData(p => ({ ...p, name: t }))}
                  selectionColor={C.accent}
                />
              </View>

              <View style={s.inputBox}>
                <TextInput
                  style={s.input}
                  placeholder="Location *"
                  placeholderTextColor={C.textSecond}
                  value={restaurantData.location}
                  onChangeText={t => setRestaurantData(p => ({ ...p, location: t }))}
                  selectionColor={C.accent}
                />
              </View>

              <View style={s.timeRow}>
                <View style={{ flex: 1 }}>
                  <Text style={s.timeLabel}>Opening</Text>
                  <TimePicker label="Opening Time" value={restaurantData.openingTime} onChange={t => setRestaurantData(p => ({ ...p, openingTime: t }))} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.timeLabel}>Closing</Text>
                  <TimePicker label="Closing Time" value={restaurantData.closingTime} onChange={t => setRestaurantData(p => ({ ...p, closingTime: t }))} />
                </View>
              </View>

              {/* ── Description Builder ── */}
              <View style={s.descSection}>
                <Text style={s.descSectionTitle}>About Your Restaurant</Text>
                <Text style={s.descSectionSub}>
                  Add headings and paragraphs to describe your restaurant. Customers will see this on the booking page.
                </Text>

                {descBlocks.map((block) => (
                  <View key={block.id} style={s.descBlock}>
                    <View style={s.descBlockHeader}>
                      <View style={[s.descTypePill, block.type === 'heading' && s.descTypePillH]}>
                        <Text style={[s.descTypeChar, block.type === 'heading' && s.descTypeCharH]}>
                          {block.type === 'heading' ? 'H' : '¶'}
                        </Text>
                      </View>
                      <Text style={s.descBlockLabel}>
                        {block.type === 'heading' ? 'Heading' : 'Paragraph'}
                      </Text>
                      {descBlocks.length > 1 && (
                        <TouchableOpacity
                          onPress={() => removeBlock(block.id)}
                          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                          style={s.descRemoveBtn}
                        >
                          <Text style={s.descRemoveText}>✕</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                    <TextInput
                      style={[
                        s.descInput,
                        block.type === 'heading' && s.descInputHeading,
                      ]}
                      placeholder={
                        block.type === 'heading'
                          ? 'e.g.  About Us'
                          : 'e.g.  We are a family-run restaurant serving authentic cuisine since 2010...'
                      }
                      placeholderTextColor={C.textThird}
                      value={block.text}
                      onChangeText={t => updateBlock(block.id, t)}
                      multiline={block.type === 'paragraph'}
                      selectionColor={C.accent}
                    />
                  </View>
                ))}

                {/* Add block row */}
                <View style={s.descAddRow}>
                  <TouchableOpacity
                    style={s.descAddBtn}
                    onPress={() => addBlock('heading')}
                    activeOpacity={0.75}
                  >
                    <Text style={s.descAddBtnH}>H</Text>
                    <Text style={s.descAddBtnText}>Add Heading</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={s.descAddBtn}
                    onPress={() => addBlock('paragraph')}
                    activeOpacity={0.75}
                  >
                    <Text style={s.descAddBtnP}>¶</Text>
                    <Text style={s.descAddBtnText}>Add Paragraph</Text>
                  </TouchableOpacity>
                </View>

                {/* Live Preview */}
                {hasPreview && (
                  <View style={s.descPreview}>
                    <View style={s.descPreviewBadge}>
                      <Text style={s.descPreviewBadgeText}>PREVIEW</Text>
                    </View>
                    {descBlocks.filter(b => b.text.trim()).map(b => (
                      b.type === 'heading'
                        ? <Text key={b.id} style={s.descPreviewH}>{b.text}</Text>
                        : <Text key={b.id} style={s.descPreviewP}>{b.text}</Text>
                    ))}
                  </View>
                )}
              </View>
            </View>
          )}

          {/* Marketing card */}
          <View style={s.marketingCard}>
            <Text style={s.marketingTitle}>Discover Restaurants to Love</Text>
            <Text style={s.marketingBody}>
              Sign up for emails to receive curated recommendations and insider tips on top restaurants in your area.
            </Text>
            <View style={s.marketingToggleRow}>
              <Switch
                value={marketing}
                onValueChange={setMarketing}
                trackColor={{ false: C.border, true: C.textSecond }}
                thumbColor={C.textPrimary}
                ios_backgroundColor={C.border}
              />
              <Text style={s.marketingToggleLabel}>Receive marketing emails</Text>
            </View>
            <Text style={s.marketingFootnote}>
              By leaving the toggle off you will be opted out of marketing emails, however, you will still receive communications regarding your bookings.
            </Text>
          </View>

        </Animated.View>

        <View style={s.footer}>
          <Text style={s.footerText}>Already have an account? </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={s.footerLink}>Sign in</Text>
          </TouchableOpacity>
        </View>

      </ScrollView>

      {/* Bottom CTA */}
      <View style={s.bottomBar}>
        {role === 'restaurant' && !showRestaurantForm ? (
          <TouchableOpacity style={s.bottomBtn} onPress={handleSignup} activeOpacity={0.85}>
            <Text style={s.bottomBtnText}>Continue</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[s.bottomBtn, loading && s.bottomBtnLoading]}
            onPress={handleSignup}
            activeOpacity={0.85}
            disabled={loading}
          >
            {loading
              ? <ActivityIndicator color={C.bg} size="small" />
              : <Text style={s.bottomBtnText}>{role === 'restaurant' ? 'Register Restaurant' : 'Create Account'}</Text>
            }
          </TouchableOpacity>
        )}
      </View>
    </KeyboardAvoidingView>
  )
}

const s = StyleSheet.create({
  root:  { flex: 1, backgroundColor: C.bg },
  inner: { flexGrow: 1, paddingHorizontal: 24, paddingTop: Platform.OS === 'ios' ? 60 : 44, paddingBottom: 24 },

  backBtn:   { marginBottom: 24 },
  backArrow: { fontSize: 22, color: C.textPrimary, fontWeight: '300' },

  logo: { width: 100, height: 100, marginBottom: 24 },

  heading:    { fontSize: 28, fontWeight: '800', color: C.textPrimary, letterSpacing: -0.5, marginBottom: 8 },
  subheading: { fontSize: 14, color: C.textSecond, lineHeight: 21, marginBottom: 28 },

  form: { gap: 12 },

  roleRow: { flexDirection: 'row', gap: 10, marginBottom: 4 },
  roleBtn: {
    flex: 1, paddingVertical: 11, borderRadius: 10,
    borderWidth: 1, borderColor: C.border,
    backgroundColor: C.bgInput, alignItems: 'center',
  },
  roleBtnActive:     { borderColor: C.accent, backgroundColor: 'rgba(240,78,55,0.1)' },
  roleBtnText:       { fontSize: 13, fontWeight: '600', color: C.textSecond },
  roleBtnTextActive: { color: C.accent },

  inputBox: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: C.bgInput,
    borderRadius: 12,
    borderWidth: 1, borderColor: C.border,
    paddingHorizontal: 16,
  },
  input: {
    flex: 1, fontSize: 15, color: C.textPrimary,
    paddingVertical: Platform.OS === 'ios' ? 16 : 14,
  },

  eyeIcon:   { width: 20, height: 14, justifyContent: 'center', alignItems: 'center' },
  eyeCircle: { width: 12, height: 12, borderRadius: 6, borderWidth: 1.5, borderColor: C.textSecond },
  eyeSlash:  {
    position: 'absolute',
    width: 18, height: 1.5,
    backgroundColor: C.textSecond,
    transform: [{ rotate: '45deg' }],
  },

  hint: { fontSize: 12, color: C.textSecond, marginTop: -4, paddingHorizontal: 4 },

  // ── Restaurant section ──
  restaurantSection: { gap: 14, borderTopWidth: 1, borderTopColor: C.border, paddingTop: 18, marginTop: 4 },
  restaurantTitle:   { fontSize: 15, fontWeight: '700', color: C.textPrimary },
  timeRow:           { flexDirection: 'row', gap: 10 },
  timeLabel:         { fontSize: 12, color: C.textSecond, marginBottom: 6 },
  timePicker: {
    backgroundColor: C.bgInput, borderRadius: 12,
    borderWidth: 1, borderColor: C.border,
    paddingHorizontal: 14, paddingVertical: 14,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  timePickerText:  { fontSize: 14, color: C.textPrimary, fontWeight: '600' },
  timePickerArrow: { fontSize: 11, color: C.textSecond },

  // ── Description Builder ──
  descSection:      { gap: 12, borderTopWidth: 1, borderTopColor: C.border, paddingTop: 18, marginTop: 4 },
  descSectionTitle: { fontSize: 15, fontWeight: '700', color: C.textPrimary },
  descSectionSub:   { fontSize: 12, color: C.textSecond, lineHeight: 18, marginTop: -6 },

  descBlock: {
    backgroundColor: C.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    padding: 14,
    gap: 10,
  },
  descBlockHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  descTypePill: {
    width: 26, height: 26,
    borderRadius: 7,
    backgroundColor: C.bgInput,
    borderWidth: 1, borderColor: C.border,
    justifyContent: 'center', alignItems: 'center',
  },
  descTypePillH: {
    backgroundColor: 'rgba(240,78,55,0.1)',
    borderColor: 'rgba(240,78,55,0.35)',
  },
  descTypeChar:  { fontSize: 12, fontWeight: '800', color: C.textThird },
  descTypeCharH: { color: C.accent },
  descBlockLabel: { fontSize: 12, color: C.textSecond, fontWeight: '600', flex: 1 },
  descRemoveBtn:  { padding: 4 },
  descRemoveText: { fontSize: 13, color: C.textThird },

  descInput: {
    fontSize: 13,
    color: C.textPrimary,
    paddingVertical: 0,
    lineHeight: 21,
    minHeight: 72,
    textAlignVertical: 'top',
  },
  descInputHeading: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.3,
    minHeight: 0,
    lineHeight: 22,
  },

  descAddRow: { flexDirection: 'row', gap: 8 },
  descAddBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: C.bgInput,
    borderRadius: 10,
    borderWidth: 1, borderColor: C.border,
    paddingVertical: 11,
  },
  descAddBtnH:    { fontSize: 13, fontWeight: '800', color: C.accent },
  descAddBtnP:    { fontSize: 15, fontWeight: '600', color: C.textSecond },
  descAddBtnText: { fontSize: 13, fontWeight: '600', color: C.textSecond },

  descPreview: {
    backgroundColor: C.bgCard,
    borderRadius: 12,
    borderWidth: 1, borderColor: C.border,
    padding: 16,
    gap: 8,
    marginTop: 2,
  },
  descPreviewBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(240,78,55,0.1)',
    borderRadius: 6,
    paddingHorizontal: 8, paddingVertical: 3,
    marginBottom: 4,
  },
  descPreviewBadgeText: { fontSize: 9, fontWeight: '800', color: C.accent, letterSpacing: 1.2 },
  descPreviewH: { fontSize: 16, fontWeight: '800', color: C.textPrimary, letterSpacing: -0.3 },
  descPreviewP: { fontSize: 13, color: C.textSecond, lineHeight: 20 },

  // ── Time picker modal ──
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center', alignItems: 'center', padding: 32,
  },
  modalBox: {
    backgroundColor: C.bgCard, borderRadius: 18,
    padding: 16, width: '100%',
    borderWidth: 1, borderColor: C.border,
  },
  modalTitle:          { fontSize: 15, fontWeight: '700', color: C.textPrimary, marginBottom: 10, paddingHorizontal: 4 },
  modalItem:           { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 13, paddingHorizontal: 12, borderRadius: 10, marginBottom: 2 },
  modalItemActive:     { backgroundColor: 'rgba(240,78,55,0.1)' },
  modalItemText:       { fontSize: 15, color: C.textSecond },
  modalItemTextActive: { color: C.accent, fontWeight: '700' },
  modalCheck:          { fontSize: 16, color: C.accent, fontWeight: '700' },

  // ── Marketing card ──
  marketingCard: {
    backgroundColor: C.bgCard, borderRadius: 14,
    borderWidth: 1, borderColor: C.border,
    padding: 18, gap: 10, marginTop: 4,
  },
  marketingTitle:       { fontSize: 16, fontWeight: '800', color: C.accent },
  marketingBody:        { fontSize: 13, color: C.textPrimary, lineHeight: 20 },
  marketingToggleRow:   { flexDirection: 'row', alignItems: 'center', gap: 12 },
  marketingToggleLabel: { fontSize: 15, fontWeight: '700', color: C.textPrimary },
  marketingFootnote:    { fontSize: 12, color: C.textSecond, lineHeight: 18 },

  // ── Footer ──
  footer:     { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 24, paddingBottom: 8 },
  footerText: { fontSize: 14, color: C.textSecond },
  footerLink: { fontSize: 14, color: C.accent, fontWeight: '700' },

  // ── Bottom bar ──
  bottomBar: {
    paddingHorizontal: 20, paddingVertical: 16,
    paddingBottom: Platform.OS === 'ios' ? 32 : 16,
    backgroundColor: C.bg,
    borderTopWidth: 1, borderTopColor: C.border,
  },
  bottomBtn: {
    backgroundColor: C.accent,
    borderRadius: 14, paddingVertical: 17,
    alignItems: 'center', justifyContent: 'center',
  },
  bottomBtnLoading: { opacity: 0.6 },
  bottomBtnText:    { color: C.white, fontSize: 16, fontWeight: '800', letterSpacing: 0.1 },

  // ── Success popup ──
  successOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.88)',
    justifyContent: 'center', alignItems: 'center', paddingHorizontal: 28,
  },
  successBox: {
    width: '100%', backgroundColor: C.bgCard,
    borderRadius: 24, padding: 32, alignItems: 'center',
    borderWidth: 1, borderColor: C.border,
    gap: 14,
  },
  successLogo:  { width: 120, height: 40, marginBottom: 4 },
  checkCircle: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: 'rgba(46,204,113,0.12)',
    borderWidth: 2, borderColor: C.success,
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 4,
  },
  checkMark: {
    width: 28, height: 16,
    borderBottomWidth: 2.5, borderLeftWidth: 2.5,
    borderColor: C.success,
    transform: [{ rotate: '-45deg' }, { translateY: -3 }],
  },
  successTitle: { fontSize: 22, fontWeight: '800', color: C.textPrimary, letterSpacing: -0.4, textAlign: 'center' },
  successBody:  { fontSize: 14, color: C.textSecond, textAlign: 'center', lineHeight: 22 },
  successBtn: {
    marginTop: 4,
    backgroundColor: 'transparent',
    borderRadius: 10,
    borderWidth: 1, borderColor: C.accent,
    paddingVertical: 10, paddingHorizontal: 28,
    alignItems: 'center', alignSelf: 'center',
  },
  successBtnText: { color: C.accent, fontSize: 13, fontWeight: '600', letterSpacing: 0.2 },
})