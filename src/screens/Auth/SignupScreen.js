import React, { useState, useRef } from 'react'
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert,
  KeyboardAvoidingView, Platform, ScrollView, Animated
} from 'react-native'
import api from '../../services/api'
import { saveAuth } from '../../store/authStore'

export default function SignupScreen({ navigation }) {
  const [name, setName]         = useState('')
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [phone, setPhone]       = useState('')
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

  const handleSignup = async () => {
    if (!name || !email || !password) {
      shake()
      Alert.alert('Missing Fields', 'Name, email and password are required.')
      return
    }
    try {
      setLoading(true)
      const res = await api.post('/auth/register', {
        name, email, password, phone, role: 'user'
      })
      await saveAuth(res.data.token, res.data.user)
    } catch (error) {
      shake()
      Alert.alert('Signup Failed', error.response?.data?.message || 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  const fields = [
    { key: 'name',     label: 'Full Name',        icon: '◈', placeholder: 'Ahmed Khan',           value: name,     set: setName,     type: 'default',       secure: false },
    { key: 'email',    label: 'Email',             icon: '◎', placeholder: 'you@example.com',      value: email,    set: setEmail,    type: 'email-address', secure: false },
    { key: 'phone',    label: 'Phone (optional)',  icon: '◐', placeholder: '03001234567',           value: phone,    set: setPhone,    type: 'phone-pad',     secure: false },
    { key: 'password', label: 'Password',          icon: '◉', placeholder: '••••••••',             value: password, set: setPassword, type: 'default',       secure: true  },
  ]

  return (
    <KeyboardAvoidingView
      style={s.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={s.inner}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={s.brandWrap}>
          <View style={s.brandMark}>
            <Text style={s.brandMarkText}>T</Text>
          </View>
          <Text style={s.brandName}>TableBook</Text>
          <Text style={s.brandTagline}>Create your free account</Text>
        </View>

        <Animated.View style={[s.form, { transform: [{ translateX: shakeAnim }] }]}>
          {fields.map(f => (
            <View key={f.key} style={s.fieldWrap}>
              <Text style={s.fieldLabel}>
                {f.label}
                {f.key !== 'phone' && <Text style={s.required}>  *</Text>}
              </Text>
              <View style={[s.inputWrap, focusedField === f.key && s.inputWrapFocused]}>
                <Text style={[s.inputIcon, focusedField === f.key && s.inputIconFocused]}>
                  {f.icon}
                </Text>
                <TextInput
                  style={s.input}
                  placeholder={f.placeholder}
                  placeholderTextColor="#c8cdd6"
                  value={f.value}
                  onChangeText={f.set}
                  keyboardType={f.type}
                  autoCapitalize={f.key === 'email' ? 'none' : 'words'}
                  secureTextEntry={f.secure}
                  onFocus={() => setFocusedField(f.key)}
                  onBlur={() => setFocusedField(null)}
                  selectionColor="#f43f5e"
                />
              </View>
            </View>
          ))}

          <TouchableOpacity
            style={[s.btn, loading && s.btnDisabled]}
            onPress={handleSignup}
            activeOpacity={0.87}
            disabled={loading}
          >
            {loading
              ? <ActivityIndicator color="#fff" size="small" />
              : <Text style={s.btnText}>Create Account</Text>
            }
          </TouchableOpacity>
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
  root:  { flex: 1, backgroundColor: '#f5f4f0' },
  inner: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 44 },
  brandWrap: { alignItems: 'center', marginBottom: 36 },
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
  form: {
    backgroundColor: '#fff',
    borderRadius: 24, padding: 24,
    borderWidth: 1, borderColor: '#eef0f4',
    shadowColor: '#64748b',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07, shadowRadius: 16, elevation: 4,
    gap: 14,
  },
  fieldWrap: { gap: 7 },
  fieldLabel: { fontSize: 12, fontWeight: '600', color: '#64748b', letterSpacing: 0.1 },
  required:   { color: '#f43f5e', fontWeight: '700' },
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
  btn: {
    backgroundColor: '#f43f5e', borderRadius: 13,
    paddingVertical: 15, alignItems: 'center', marginTop: 4,
    shadowColor: '#f43f5e',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.28, shadowRadius: 12, elevation: 6,
  },
  btnDisabled: { backgroundColor: '#fda4af', shadowOpacity: 0 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 28 },
  footerText: { fontSize: 14, color: '#94a3b8' },
  footerLink: { fontSize: 14, color: '#f43f5e', fontWeight: '700' },
})