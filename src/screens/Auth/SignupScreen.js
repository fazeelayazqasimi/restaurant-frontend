import React, { useState, useRef } from 'react'
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert,
  KeyboardAvoidingView, Platform, ScrollView,
  Animated, Modal, FlatList
} from 'react-native'
import api from '../../services/api'
import { saveAuth } from '../../store/authStore'

const TIME_SLOTS = Array.from({ length: 24 }, (_, i) => `${i.toString().padStart(2, '0')}:00`)

// ✅ FIX: TimePicker bahar nikala — component stable rahega
function TimePicker({ value, onChange, label }) {
  const [visible, setVisible] = useState(false)
  return (
    <>
      <TouchableOpacity style={s.timePicker} onPress={() => setVisible(true)}>
        <Text style={s.timePickerText}>{value}</Text>
        <Text style={s.timePickerArrow}>▾</Text>
      </TouchableOpacity>
      <Modal transparent animationType="fade" visible={visible} onRequestClose={() => setVisible(false)}>
        <TouchableOpacity style={s.modalOverlay} onPress={() => setVisible(false)} activeOpacity={1}>
          <View style={s.modalBox}>
            <Text style={s.modalTitle}>Select {label}</Text>
            <FlatList
              data={TIME_SLOTS}
              keyExtractor={t => t}
              style={{ maxHeight: 280 }}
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

// ✅ FIX: Field component bahar nikala — yeh THE main bug tha
// Pehle yeh SignupScreen ke andar tha → har keystroke pe naya component
// banta tha → React unmount/remount karta tha → keyboard band ho jaata tha
function Field({ label, value, onChange, placeholder, keyboardType, secureTextEntry, focusedField, setFocusedField, fieldKey }) {
  return (
    <View style={s.fieldWrap}>
      <Text style={s.fieldLabel}>{label} <Text style={s.required}>*</Text></Text>
      <View style={[s.inputWrap, focusedField === fieldKey && s.inputWrapFocused]}>
        <TextInput
          style={s.input}
          placeholder={placeholder}
          placeholderTextColor="#c8cdd6"
          value={value}
          onChangeText={onChange}
          keyboardType={keyboardType || 'default'}
          autoCapitalize="none"
          secureTextEntry={secureTextEntry}
          onFocus={() => setFocusedField(fieldKey)}
          onBlur={() => setFocusedField(null)}
          selectionColor="#f43f5e"
        />
      </View>
    </View>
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
  const [restaurantData, setRestaurantData] = useState({
    name: '', location: '', openingTime: '12:00', closingTime: '23:00', description: '',
  })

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
      shake(); return Alert.alert('Invalid Phone', 'Please enter a valid phone number (10-15 digits).')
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

      if (role === 'restaurant') {
        Alert.alert(
          'Registration Submitted',
          'Your restaurant registration is pending admin approval.',
          [{ text: 'OK', onPress: () => navigation.navigate('Login') }]
        )
      } else {
        await saveAuth(res.data.token, res.data.user)
      }
    } catch (err) {
      shake()
      Alert.alert('Signup Failed', err.response?.data?.message || 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        contentContainerStyle={s.inner}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"  // ✅ FIX: scroll karte waqt keyboard band na ho
      >

        {/* Brand */}
        <View style={s.brandWrap}>
          <View style={s.brandMark}>
            <Text style={s.brandMarkText}>T</Text>
          </View>
          <Text style={s.brandName}>TableBook</Text>
          <Text style={s.brandTagline}>Create your account</Text>
        </View>

        <Animated.View style={[s.form, { transform: [{ translateX: shakeAnim }] }]}>

          {/* Role */}
          <View style={s.fieldWrap}>
            <Text style={s.fieldLabel}>Account Type <Text style={s.required}>*</Text></Text>
            <View style={s.roleRow}>
              <TouchableOpacity
                style={[s.roleBtn, role === 'user' && s.roleBtnActive]}
                onPress={() => { setRole('user'); setShowRestaurantForm(false) }}
              >
                <Text style={[s.roleIcon, role === 'user' && s.roleIconActive]}>◎</Text>
                <Text style={[s.roleText, role === 'user' && s.roleTextActive]}>Customer</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.roleBtn, role === 'restaurant' && s.roleBtnActive]}
                onPress={() => { setRole('restaurant'); setShowRestaurantForm(false) }}
              >
                <Text style={[s.roleIcon, role === 'restaurant' && s.roleIconActive]}>◉</Text>
                <Text style={[s.roleText, role === 'restaurant' && s.roleTextActive]}>Restaurant Owner</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* ✅ FIX: focusedField aur setFocusedField pass karo props mein */}
          <Field
            label="Full Name" fieldKey="name"
            value={name} onChange={setName}
            placeholder="Ahmed Khan"
            focusedField={focusedField} setFocusedField={setFocusedField}
          />
          <Field
            label="Email" fieldKey="email"
            value={email} onChange={setEmail}
            placeholder="you@example.com" keyboardType="email-address"
            focusedField={focusedField} setFocusedField={setFocusedField}
          />
          <Field
            label="Phone Number" fieldKey="phone"
            value={phone} onChange={setPhone}
            placeholder="03001234567" keyboardType="phone-pad"
            focusedField={focusedField} setFocusedField={setFocusedField}
          />
          <Field
            label="Password" fieldKey="password"
            value={password} onChange={setPassword}
            placeholder="••••••••" secureTextEntry
            focusedField={focusedField} setFocusedField={setFocusedField}
          />

          {/* Restaurant form */}
          {role === 'restaurant' && showRestaurantForm && (
            <View style={s.restaurantSection}>
              <Text style={s.restaurantTitle}>🍽 Restaurant Details</Text>

              <View style={s.fieldWrap}>
                <Text style={s.fieldLabel}>Restaurant Name <Text style={s.required}>*</Text></Text>
                <TextInput
                  style={s.restaurantInput}
                  placeholder="e.g., Kababjees"
                  placeholderTextColor="#c8cdd6"
                  value={restaurantData.name}
                  onChangeText={t => setRestaurantData(p => ({ ...p, name: t }))}
                />
              </View>

              <View style={s.fieldWrap}>
                <Text style={s.fieldLabel}>Location <Text style={s.required}>*</Text></Text>
                <TextInput
                  style={s.restaurantInput}
                  placeholder="e.g., DHA Phase 6, Karachi"
                  placeholderTextColor="#c8cdd6"
                  value={restaurantData.location}
                  onChangeText={t => setRestaurantData(p => ({ ...p, location: t }))}
                />
              </View>

              {/* Time Picker */}
              <View style={s.timeRow}>
                <View style={{ flex: 1 }}>
                  <Text style={s.fieldLabel}>Opening Time</Text>
                  <TimePicker
                    label="Opening Time"
                    value={restaurantData.openingTime}
                    onChange={t => setRestaurantData(p => ({ ...p, openingTime: t }))}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.fieldLabel}>Closing Time</Text>
                  <TimePicker
                    label="Closing Time"
                    value={restaurantData.closingTime}
                    onChange={t => setRestaurantData(p => ({ ...p, closingTime: t }))}
                  />
                </View>
              </View>

              <View style={s.fieldWrap}>
                <Text style={s.fieldLabel}>Description (Optional)</Text>
                <TextInput
                  style={[s.restaurantInput, s.textArea]}
                  placeholder="Describe your restaurant..."
                  placeholderTextColor="#c8cdd6"
                  multiline
                  numberOfLines={3}
                  value={restaurantData.description}
                  onChangeText={t => setRestaurantData(p => ({ ...p, description: t }))}
                />
              </View>
            </View>
          )}

          {/* Continue / Submit */}
          {role === 'restaurant' && !showRestaurantForm ? (
            <TouchableOpacity style={s.continueBtn} onPress={handleSignup}>
              <Text style={s.continueBtnText}>Continue →</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[s.btn, loading && s.btnDisabled]}
              onPress={handleSignup}
              activeOpacity={0.87}
              disabled={loading}
            >
              {loading
                ? <ActivityIndicator color="#fff" size="small" />
                : <Text style={s.btnText}>
                    {role === 'restaurant' ? 'Register Restaurant' : 'Create Account'}
                  </Text>
              }
            </TouchableOpacity>
          )}
        </Animated.View>

        <View style={s.footer}>
          <Text style={s.footerText}>Already have an account? </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={s.footerLink}>Sign in</Text>
          </TouchableOpacity>
        </View>

      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f5f4f0' },
  inner: { flexGrow: 1, paddingHorizontal: 24, paddingVertical: 44 },

  brandWrap: { alignItems: 'center', marginBottom: 36 },
  brandMark: {
    width: 60, height: 60, backgroundColor: '#f43f5e',
    borderRadius: 18, justifyContent: 'center', alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#f43f5e', shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28, shadowRadius: 16, elevation: 10,
  },
  brandMarkText: { color: '#fff', fontSize: 28, fontWeight: '800' },
  brandName:     { fontSize: 24, fontWeight: '800', color: '#0f172a', letterSpacing: -0.4, marginBottom: 6 },
  brandTagline:  { fontSize: 14, color: '#94a3b8' },

  form: {
    backgroundColor: '#fff', borderRadius: 24, padding: 24,
    borderWidth: 1, borderColor: '#eef0f4',
    shadowColor: '#64748b', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07, shadowRadius: 16, elevation: 4, gap: 14,
  },

  roleRow: { flexDirection: 'row', gap: 12 },
  roleBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: 8, paddingVertical: 12,
    borderRadius: 12, borderWidth: 1.5,
    borderColor: '#eef0f4', backgroundColor: '#f8f9fb',
  },
  roleBtnActive: { backgroundColor: '#fef2f4', borderColor: '#f43f5e' },
  roleIcon:      { fontSize: 16, color: '#94a3b8' },
  roleIconActive:{ color: '#f43f5e' },
  roleText:      { fontSize: 13, fontWeight: '600', color: '#64748b' },
  roleTextActive:{ color: '#f43f5e' },

  fieldWrap: { gap: 7 },
  fieldLabel: { fontSize: 12, fontWeight: '600', color: '#64748b', letterSpacing: 0.1 },
  required:   { color: '#f43f5e', fontWeight: '700' },

  inputWrap: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#f8f9fb', borderRadius: 12,
    borderWidth: 1.5, borderColor: '#eef0f4', paddingHorizontal: 14,
  },
  inputWrapFocused: { borderColor: '#f43f5e', backgroundColor: '#fff' },
  input: { flex: 1, fontSize: 15, color: '#0f172a', paddingVertical: Platform.OS === 'ios' ? 14 : 12 },

  restaurantSection: {
    borderTopWidth: 1, borderTopColor: '#eef0f4',
    paddingTop: 16, gap: 14, marginTop: 4,
  },
  restaurantTitle: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  restaurantInput: {
    backgroundColor: '#f8f9fb', borderRadius: 12,
    borderWidth: 1.5, borderColor: '#eef0f4',
    paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 15, color: '#0f172a',
  },
  textArea: { minHeight: 80, textAlignVertical: 'top' },

  timeRow: { flexDirection: 'row', gap: 12 },
  timePicker: {
    backgroundColor: '#f8f9fb', borderRadius: 12,
    borderWidth: 1.5, borderColor: '#eef0f4',
    paddingHorizontal: 14, paddingVertical: 12,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  timePickerText:  { fontSize: 14, color: '#0f172a', fontWeight: '600' },
  timePickerArrow: { fontSize: 12, color: '#94a3b8' },

  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center', alignItems: 'center', padding: 32,
  },
  modalBox: {
    backgroundColor: '#fff', borderRadius: 20,
    padding: 16, width: '100%',
    shadowColor: '#000', shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15, shadowRadius: 24, elevation: 10,
  },
  modalTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a', marginBottom: 12, paddingHorizontal: 4 },
  modalItem: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 12, paddingHorizontal: 12,
    borderRadius: 10, marginBottom: 2,
  },
  modalItemActive:    { backgroundColor: '#fef2f4' },
  modalItemText:      { fontSize: 15, color: '#334155' },
  modalItemTextActive:{ color: '#f43f5e', fontWeight: '700' },
  modalCheck:         { fontSize: 14, color: '#f43f5e', fontWeight: '700' },

  continueBtn: {
    backgroundColor: '#f43f5e', borderRadius: 13,
    paddingVertical: 15, alignItems: 'center', marginTop: 8,
  },
  continueBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },

  btn: {
    backgroundColor: '#f43f5e', borderRadius: 13,
    paddingVertical: 15, alignItems: 'center', marginTop: 4,
    shadowColor: '#f43f5e', shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.28, shadowRadius: 12, elevation: 6,
  },
  btnDisabled: { backgroundColor: '#fda4af', shadowOpacity: 0 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700' },

  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 28 },
  footerText: { fontSize: 14, color: '#94a3b8' },
  footerLink: { fontSize: 14, color: '#f43f5e', fontWeight: '700' },
})