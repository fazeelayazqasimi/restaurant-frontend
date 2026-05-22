import React, { useState, useRef } from 'react'
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert,
  KeyboardAvoidingView, Platform, Animated, Modal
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
}

// Logo component
function Logo({ size = 28 }) {
  return (
    <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}>
      <View style={{
        position: 'absolute', left: size * 0.25, top: 0,
        width: size * 0.08, height: size * 0.55,
        backgroundColor: C.accent, borderRadius: 2,
      }} />
      <View style={{
        position: 'absolute', left: size * 0.25 - size * 0.1, top: 0,
        width: size * 0.08, height: size * 0.28,
        backgroundColor: C.accent, borderRadius: 1,
      }} />
      <View style={{
        position: 'absolute', left: size * 0.25 + size * 0.1, top: 0,
        width: size * 0.08, height: size * 0.28,
        backgroundColor: C.accent, borderRadius: 1,
      }} />
      <View style={{
        position: 'absolute', right: size * 0.18, top: 0,
        width: size * 0.09, height: size * 0.55,
        backgroundColor: C.textPrimary, borderRadius: 2,
      }} />
      <View style={{
        position: 'absolute', right: size * 0.18, top: 0,
        width: size * 0.15, height: size * 0.22,
        backgroundColor: C.textPrimary, borderTopRightRadius: 8, borderRadius: 2,
      }} />
    </View>
  )
}

export default function LoginScreen({ navigation }) {
  const [role, setRole]         = useState(null)
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [hidePass, setHidePass] = useState(true)
  const [loading, setLoading]   = useState(false)
  const [focusedField, setFocusedField] = useState(null)

  const shakeAnim = useRef(new Animated.Value(0)).current

  const shake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 8,  duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -8, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 6,  duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0,  duration: 60, useNativeDriver: true }),
    ]).start()
  }

  const handleLogin = async () => {
    if (!email || !password) {
      shake()
      Alert.alert('Missing Fields', 'Please enter your email and password.')
      return
    }
    try {
      setLoading(true)
      const res = await api.post('/auth/login', { email, password, role })
      await saveAuth(res.data.token, res.data.user)
    } catch (error) {
      shake()
      Alert.alert('Login Failed', error.response?.data?.message || 'Please check your credentials.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>

      {/* ── Role picker modal ── */}
      <Modal transparent animationType="fade" visible={role === null}>
        <View style={s.overlay}>
          <View style={s.popup}>

            {/* Logo in popup */}
            <View style={s.popupLogoRow}>
              <Logo size={30} />
              <Text style={s.popupBrandName}>My Table</Text>
            </View>

            <Text style={s.popupTitle}>Welcome back</Text>
            <Text style={s.popupSub}>How would you like to sign in?</Text>

            <TouchableOpacity style={s.popupBtn} onPress={() => setRole('user')} activeOpacity={0.82}>
              <View style={s.popupBtnContent}>
                <Text style={s.popupBtnTitle}>Customer</Text>
                <Text style={s.popupBtnSub}>Book a table at your favourite restaurant</Text>
              </View>
              <Text style={s.popupArrow}>{'>'}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={s.popupBtn} onPress={() => setRole('restaurant')} activeOpacity={0.82}>
              <View style={s.popupBtnContent}>
                <Text style={s.popupBtnTitle}>Restaurant Owner</Text>
                <Text style={s.popupBtnSub}>Manage your restaurant and reservations</Text>
              </View>
              <Text style={s.popupArrow}>{'>'}</Text>
            </TouchableOpacity>

          </View>
        </View>
      </Modal>

      {/* ── Main form ── */}
      <View style={s.inner}>

        {/* Back */}
        <TouchableOpacity style={s.backBtn} onPress={() => navigation.goBack()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Text style={s.backArrow}>{'<'}</Text>
        </TouchableOpacity>

        {/* Logo row */}
        <View style={s.logoRow}>
          <Logo size={26} />
          <Text style={s.brandName}>My Table</Text>
        </View>

        {/* Heading */}
        <Text style={s.heading}>Sign In</Text>
        <Text style={s.subheading}>
          Signing in as{' '}
          <Text style={s.roleLabel}>{role === 'restaurant' ? 'Restaurant Owner' : 'Customer'}</Text>
          {'  '}
          <Text style={s.changeRole} onPress={() => setRole(null)}>change</Text>
        </Text>

        <Animated.View style={[s.form, { transform: [{ translateX: shakeAnim }] }]}>

          {/* Email */}
          <View style={[s.inputBox, focusedField === 'email' && s.inputBoxFocused]}>
            <TextInput
              style={s.input}
              placeholder="Email *"
              placeholderTextColor={C.textSecond}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              onFocus={() => setFocusedField('email')}
              onBlur={() => setFocusedField(null)}
              selectionColor={C.accent}
            />
          </View>

          {/* Password */}
          <View style={[s.inputBox, focusedField === 'password' && s.inputBoxFocused]}>
            <TextInput
              style={s.input}
              placeholder="Password *"
              placeholderTextColor={C.textSecond}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={hidePass}
              onFocus={() => setFocusedField('password')}
              onBlur={() => setFocusedField(null)}
              selectionColor={C.accent}
            />
            <TouchableOpacity onPress={() => setHidePass(p => !p)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <View style={s.eyeIcon}>
                <View style={s.eyeCircle} />
                {hidePass && <View style={s.eyeSlash} />}
              </View>
            </TouchableOpacity>
          </View>

        </Animated.View>

        {/* Footer */}
        <View style={s.footer}>
          <Text style={s.footerText}>Don't have an account? </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Signup')}>
            <Text style={s.footerLink}>Create one</Text>
          </TouchableOpacity>
        </View>

      </View>

      {/* Bottom CTA */}
      <View style={s.bottomBar}>
        <TouchableOpacity
          style={[s.bottomBtn, loading && s.bottomBtnLoading]}
          onPress={handleLogin}
          activeOpacity={0.85}
          disabled={loading}
        >
          {loading
            ? <ActivityIndicator color={C.bg} size="small" />
            : <Text style={s.bottomBtnText}>Sign In</Text>
          }
        </TouchableOpacity>
      </View>

    </KeyboardAvoidingView>
  )
}

const s = StyleSheet.create({
  root:  { flex: 1, backgroundColor: C.bg },
  inner: { flex: 1, paddingHorizontal: 24, paddingTop: Platform.OS === 'ios' ? 60 : 44 },

  backBtn:   { marginBottom: 20 },
  backArrow: { fontSize: 22, color: C.textPrimary, fontWeight: '300' },

  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 28,
  },
  brandName: {
    fontSize: 16,
    fontWeight: '900',
    color: C.textPrimary,
    letterSpacing: 3,
  },

  heading:    { fontSize: 28, fontWeight: '800', color: C.textPrimary, letterSpacing: -0.5, marginBottom: 8 },
  subheading: { fontSize: 14, color: C.textSecond, marginBottom: 32 },
  roleLabel:  { color: C.textPrimary, fontWeight: '600' },
  changeRole: { color: C.accent, textDecorationLine: 'underline' },

  form: { gap: 12 },

  inputBox: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: C.bgInput,
    borderRadius: 12,
    borderWidth: 1, borderColor: C.border,
    paddingHorizontal: 16,
  },
  inputBoxFocused: { borderColor: C.borderFocus },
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

  // Role popup
  overlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24,
  },
  popup: {
    width: '100%', backgroundColor: C.bgCard,
    borderRadius: 24, padding: 28, alignItems: 'center',
    borderWidth: 1, borderColor: C.border,
  },
  popupLogoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 18,
  },
  popupBrandName: {
    fontSize: 16,
    fontWeight: '900',
    color: C.textPrimary,
    letterSpacing: 3,
  },
  popupTitle:    { fontSize: 20, fontWeight: '800', color: C.textPrimary, marginBottom: 6 },
  popupSub:      { fontSize: 13, color: C.textSecond, marginBottom: 24 },

  popupBtn: {
    width: '100%', flexDirection: 'row', alignItems: 'center',
    backgroundColor: C.bgInput, borderRadius: 14,
    borderWidth: 1, borderColor: C.border,
    padding: 18, marginBottom: 10, gap: 12,
  },
  popupBtnContent: { flex: 1 },
  popupBtnTitle:   { fontSize: 15, fontWeight: '700', color: C.textPrimary, marginBottom: 3 },
  popupBtnSub:     { fontSize: 12, color: C.textSecond },
  popupArrow:      { fontSize: 18, color: C.textThird, fontWeight: '300' },

  // Footer
  footer:     { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 32 },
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
})