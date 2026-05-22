import React, { useState, useRef } from 'react'
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert,
  KeyboardAvoidingView, Platform, ScrollView,
  Animated, Modal, FlatList, Switch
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
                  {item === value && <Text style={s.modalCheck}>+</Text>}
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

// ── Success Popup ──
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

          {/* Check circle */}
          <View style={s.checkCircle}>
            <View style={s.checkMark} />
          </View>

          <Text style={s.successTitle}>
            {isRestaurant ? 'Application Submitted!' : 'Account Created!'}
          </Text>

          <Text style={s.successBody}>
            {isRestaurant
              ? 'Your restaurant registration is pending admin approval. You\'ll be notified once it\'s reviewed.'
              : 'Welcome to Seatly! Your account is ready. Start discovering restaurants to love.'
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
    name: '', location: '', openingTime: '12:00', closingTime: '23:00', description: '',
  })

  // Success popup state
  const [successVisible, setSuccessVisible] = useState(false)
  const [successIsRestaurant, setSuccessIsRestaurant] = useState(false)

  const shakeAnim = useRef(new Animated.Value(0)).current

  const shake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 8,  duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -8, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 6,  duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0,  duration: 60, useNativeDriver: true }),
    ]).start()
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
      if (role === 'restaurant') payload.restaurant = restaurantData
      const res = await api.post('/auth/register', payload)

      // Show success popup instead of Alert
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

  return (
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>

      {/* Success popup */}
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

          <Field label="First Name"    fieldKey="name"     value={name}     onChange={setName}     focusedField={focusedField} setFocusedField={setFocusedField} />
          <Field label="Email"         fieldKey="email"    value={email}    onChange={setEmail}    keyboardType="email-address" focusedField={focusedField} setFocusedField={setFocusedField} />
          <Field label="Phone"         fieldKey="phone"    value={phone}    onChange={setPhone}    keyboardType="phone-pad" focusedField={focusedField} setFocusedField={setFocusedField} />
          <Field label="Password"      fieldKey="password" value={password} onChange={setPassword} secureTextEntry focusedField={focusedField} setFocusedField={setFocusedField} />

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

              <View style={[s.inputBox, { alignItems: 'flex-start' }]}>
                <TextInput
                  style={[s.input, { minHeight: 80, textAlignVertical: 'top', paddingTop: 14 }]}
                  placeholder="Description (optional)"
                  placeholderTextColor={C.textSecond}
                  multiline
                  value={restaurantData.description}
                  onChangeText={t => setRestaurantData(p => ({ ...p, description: t }))}
                  selectionColor={C.accent}
                />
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

  heading:    { fontSize: 28, fontWeight: '800', color: C.textPrimary, letterSpacing: -0.5, marginBottom: 8 },
  subheading: { fontSize: 14, color: C.textSecond, lineHeight: 21, marginBottom: 28 },

  form: { gap: 12 },

  // Role
  roleRow: { flexDirection: 'row', gap: 10, marginBottom: 4 },
  roleBtn: {
    flex: 1, paddingVertical: 11, borderRadius: 10,
    borderWidth: 1, borderColor: C.border,
    backgroundColor: C.bgInput, alignItems: 'center',
  },
  roleBtnActive: { borderColor: C.accent, backgroundColor: 'rgba(240,78,55,0.1)' },
  roleBtnText:      { fontSize: 13, fontWeight: '600', color: C.textSecond },
  roleBtnTextActive:{ color: C.accent },

  // Input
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

  // Restaurant
  restaurantSection: { gap: 12, borderTopWidth: 1, borderTopColor: C.border, paddingTop: 16, marginTop: 4 },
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

  // Modal
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center', alignItems: 'center', padding: 32,
  },
  modalBox: {
    backgroundColor: C.bgCard, borderRadius: 18,
    padding: 16, width: '100%',
    borderWidth: 1, borderColor: C.border,
  },
  modalTitle:         { fontSize: 15, fontWeight: '700', color: C.textPrimary, marginBottom: 10, paddingHorizontal: 4 },
  modalItem:          { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 13, paddingHorizontal: 12, borderRadius: 10, marginBottom: 2 },
  modalItemActive:    { backgroundColor: 'rgba(240,78,55,0.1)' },
  modalItemText:      { fontSize: 15, color: C.textSecond },
  modalItemTextActive:{ color: C.accent, fontWeight: '700' },
  modalCheck:         { fontSize: 16, color: C.accent, fontWeight: '700' },

  // Marketing card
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

  // Footer
  footer:     { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 24, paddingBottom: 8 },
  footerText: { fontSize: 14, color: C.textSecond },
  footerLink: { fontSize: 14, color: C.accent, fontWeight: '700' },

  // Bottom bar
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
  bottomBtnText: { color: C.white, fontSize: 16, fontWeight: '800', letterSpacing: 0.1 },

  // ── Success Popup ──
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
  successTitle: {
    fontSize: 22, fontWeight: '800',
    color: C.textPrimary, letterSpacing: -0.4,
    textAlign: 'center',
  },
  successBody: {
    fontSize: 14, color: C.textSecond,
    textAlign: 'center', lineHeight: 22,
  },
  successBtn: {
      marginTop: 4,
  backgroundColor: 'transparent',
  borderRadius: 10,
  borderWidth: 1,
  borderColor: C.accent,
  paddingVertical: 10,
  paddingHorizontal: 28,
  alignItems: 'center',
  alignSelf: 'center', 
  },
  successBtnText: {
     color: C.accent,           // white ki jagah accent color
  fontSize: 13,              // 16 se 13
  fontWeight: '600',         // 800 se 600
  letterSpacing: 0.2,
  },
})