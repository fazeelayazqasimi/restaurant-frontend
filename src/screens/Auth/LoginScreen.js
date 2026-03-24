import React, { useState, useRef } from 'react'
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert,
  KeyboardAvoidingView, Platform, Animated
} from 'react-native'
import api from '../../services/api'
import { saveAuth } from '../../store/authStore'

export default function LoginScreen({ navigation }) {
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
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
      const res = await api.post('/auth/login', { email, password })
      await saveAuth(res.data.token, res.data.user)
      // navigation.replace('Main') -- hata diya
    } catch (error) {
      shake()
      Alert.alert('Login Failed', error.response?.data?.message || 'Please check your credentials.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <KeyboardAvoidingView
      style={s.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={s.inner}>

        {/* Brand */}
        <View style={s.brandWrap}>
          <View style={s.brandMark}>
            <Text style={s.brandMarkText}>T</Text>
          </View>
          <Text style={s.brandName}>TableBook</Text>
          <Text style={s.brandTagline}>Sign in to your account</Text>
        </View>

        {/* Form */}
        <Animated.View style={[s.form, { transform: [{ translateX: shakeAnim }] }]}>

          {/* Email */}
          <View style={s.fieldWrap}>
            <Text style={s.fieldLabel}>Email</Text>
            <View style={[s.inputWrap, focusedField === 'email' && s.inputWrapFocused]}>
              <Text style={[s.inputIcon, focusedField === 'email' && s.inputIconFocused]}>◎</Text>
              <TextInput
                style={s.input}
                placeholder="you@example.com"
                placeholderTextColor="#c8cdd6"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                onFocus={() => setFocusedField('email')}
                onBlur={() => setFocusedField(null)}
                selectionColor="#f43f5e"
              />
            </View>
          </View>

          {/* Password */}
          <View style={s.fieldWrap}>
            <Text style={s.fieldLabel}>Password</Text>
            <View style={[s.inputWrap, focusedField === 'password' && s.inputWrapFocused]}>
              <Text style={[s.inputIcon, focusedField === 'password' && s.inputIconFocused]}>◉</Text>
              <TextInput
                style={s.input}
                placeholder="••••••••"
                placeholderTextColor="#c8cdd6"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                onFocus={() => setFocusedField('password')}
                onBlur={() => setFocusedField(null)}
                selectionColor="#f43f5e"
              />
            </View>
          </View>

          {/* Submit */}
          <TouchableOpacity
            style={[s.btn, loading && s.btnDisabled]}
            onPress={handleLogin}
            activeOpacity={0.87}
            disabled={loading}
          >
            {loading
              ? <ActivityIndicator color="#fff" size="small" />
              : <Text style={s.btnText}>Sign In</Text>
            }
          </TouchableOpacity>

        </Animated.View>

        {/* Footer link */}
        <View style={s.footer}>
          <Text style={s.footerText}>Don't have an account? </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Signup')}>
            <Text style={s.footerLink}>Create one</Text>
          </TouchableOpacity>
        </View>

      </View>
    </KeyboardAvoidingView>
  )
}

const s = StyleSheet.create({
  root:  { flex: 1, backgroundColor: '#f5f4f0' },
  inner: { flex: 1, justifyContent: 'center', paddingHorizontal: 24 },

  // Brand
  brandWrap: { alignItems: 'center', marginBottom: 44 },
  brandMark: {
    width: 60, height: 60, backgroundColor: '#f43f5e',
    borderRadius: 18, justifyContent: 'center', alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#f43f5e',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28, shadowRadius: 16, elevation: 10,
  },
  brandMarkText: { color: '#fff', fontSize: 28, fontWeight: '800' },
  brandName:     { fontSize: 24, fontWeight: '800', color: '#0f172a', letterSpacing: -0.4, marginBottom: 6 },
  brandTagline:  { fontSize: 14, color: '#94a3b8' },

  // Form card
  form: {
    backgroundColor: '#fff',
    borderRadius: 24, padding: 24,
    borderWidth: 1, borderColor: '#eef0f4',
    shadowColor: '#64748b',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07, shadowRadius: 16, elevation: 4,
    gap: 16,
  },

  // Field
  fieldWrap: { gap: 7 },
  fieldLabel: { fontSize: 12, fontWeight: '600', color: '#64748b', letterSpacing: 0.1 },

  inputWrap: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#f8f9fb',
    borderRadius: 12, borderWidth: 1.5, borderColor: '#eef0f4',
    paddingHorizontal: 14, gap: 10,
  },
  inputWrapFocused: { borderColor: '#f43f5e', backgroundColor: '#fff' },

  inputIcon:        { fontSize: 15, color: '#c8cdd6', lineHeight: 20 },
  inputIconFocused: { color: '#f43f5e' },

  input: {
    flex: 1, fontSize: 15, color: '#0f172a',
    paddingVertical: Platform.OS === 'ios' ? 14 : 12,
  },

  // Button
  btn: {
    backgroundColor: '#f43f5e', borderRadius: 13,
    paddingVertical: 15, alignItems: 'center', marginTop: 4,
    shadowColor: '#f43f5e',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.28, shadowRadius: 12, elevation: 6,
  },
  btnDisabled: { backgroundColor: '#fda4af', shadowOpacity: 0 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700' },

  // Footer
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 28 },
  footerText: { fontSize: 14, color: '#94a3b8' },
  footerLink: { fontSize: 14, color: '#f43f5e', fontWeight: '700' },
})