import React, { useState, useRef } from 'react'
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert,
  KeyboardAvoidingView, Platform, ScrollView, Animated
} from 'react-native'
import api from '../../services/api'
import { saveAuth } from '../../store/authStore'

export default function SignupScreen({ navigation }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [phone, setPhone] = useState('')
  const [role, setRole] = useState('user')
  const [loading, setLoading] = useState(false)
  const [focusedField, setFocusedField] = useState(null)
  const [restaurantData, setRestaurantData] = useState({
    name: '',
    location: '',
    openingTime: '12:00',
    closingTime: '23:00',
    description: ''
  })
  const [showRestaurantForm, setShowRestaurantForm] = useState(false)

  const shakeAnim = useRef(new Animated.Value(0)).current

  const shake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 8, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -8, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 6, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 60, useNativeDriver: true }),
    ]).start()
  }

  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
  }

  const validatePhone = (phone) => {
    const phoneRegex = /^[0-9]{10,15}$/
    return phoneRegex.test(phone)
  }

  const handleSignup = async () => {
    if (!name || !email || !password || !phone) {
      shake()
      Alert.alert('Missing Fields', 'All fields are required.')
      return
    }

    if (!validateEmail(email)) {
      shake()
      Alert.alert('Invalid Email', 'Please enter a valid email address.')
      return
    }

    if (!validatePhone(phone)) {
      shake()
      Alert.alert('Invalid Phone', 'Please enter a valid phone number (10-15 digits).')
      return
    }

    if (password.length < 6) {
      shake()
      Alert.alert('Weak Password', 'Password must be at least 6 characters.')
      return
    }

    if (role === 'restaurant' && !showRestaurantForm) {
      setShowRestaurantForm(true)
      return
    }

    if (role === 'restaurant' && (!restaurantData.name || !restaurantData.location)) {
      shake()
      Alert.alert('Missing Fields', 'Please fill restaurant details.')
      return
    }

    try {
      setLoading(true)
      const payload = { name, email, password, phone, role }
      
      if (role === 'restaurant') {
        payload.restaurant = restaurantData
      }
      
      const res = await api.post('/auth/register', payload)
      
      if (role === 'restaurant') {
        Alert.alert(
          'Registration Submitted',
          'Your restaurant registration is pending admin approval. You will be notified once approved.',
          [{ text: 'OK', onPress: () => navigation.navigate('Login') }]
        )
      } else {
        await saveAuth(res.data.token, res.data.user)
      }
    } catch (error) {
      shake()
      Alert.alert('Signup Failed', error.response?.data?.message || 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  const timeSlots = Array.from({ length: 24 }, (_, i) => {
    const hour = i.toString().padStart(2, '0')
    return `${hour}:00`
  })

  return (
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={s.inner} showsVerticalScrollIndicator={false}>
        <View style={s.brandWrap}>
          <View style={s.brandMark}>
            <Text style={s.brandMarkText}>T</Text>
          </View>
          <Text style={s.brandName}>TableBook</Text>
          <Text style={s.brandTagline}>Create your account</Text>
        </View>

        <Animated.View style={[s.form, { transform: [{ translateX: shakeAnim }] }]}>
          
          {/* Role Selection */}
          <View style={s.roleWrap}>
            <Text style={s.fieldLabel}>Account Type <Text style={s.required}>*</Text></Text>
            <View style={s.roleRow}>
              <TouchableOpacity style={[s.roleBtn, role === 'user' && s.roleBtnActive]} onPress={() => { setRole('user'); setShowRestaurantForm(false) }}>
                <Text style={[s.roleIcon, role === 'user' && s.roleIconActive]}>◎</Text>
                <Text style={[s.roleText, role === 'user' && s.roleTextActive]}>Customer</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[s.roleBtn, role === 'restaurant' && s.roleBtnActive]} onPress={() => { setRole('restaurant'); setShowRestaurantForm(false) }}>
                <Text style={[s.roleIcon, role === 'restaurant' && s.roleIconActive]}>◉</Text>
                <Text style={[s.roleText, role === 'restaurant' && s.roleTextActive]}>Restaurant Owner</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Basic Info */}
          <View style={s.fieldWrap}>
            <Text style={s.fieldLabel}>Full Name <Text style={s.required}>*</Text></Text>
            <View style={[s.inputWrap, focusedField === 'name' && s.inputWrapFocused]}>
              <Text style={[s.inputIcon, focusedField === 'name' && s.inputIconFocused]}>◈</Text>
              <TextInput style={s.input} placeholder="Ahmed Khan" placeholderTextColor="#c8cdd6" value={name} onChangeText={setName} onFocus={() => setFocusedField('name')} onBlur={() => setFocusedField(null)} selectionColor="#f43f5e" />
            </View>
          </View>

          <View style={s.fieldWrap}>
            <Text style={s.fieldLabel}>Email <Text style={s.required}>*</Text></Text>
            <View style={[s.inputWrap, focusedField === 'email' && s.inputWrapFocused]}>
              <Text style={[s.inputIcon, focusedField === 'email' && s.inputIconFocused]}>◎</Text>
              <TextInput style={s.input} placeholder="you@example.com" placeholderTextColor="#c8cdd6" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" onFocus={() => setFocusedField('email')} onBlur={() => setFocusedField(null)} selectionColor="#f43f5e" />
            </View>
          </View>

          <View style={s.fieldWrap}>
            <Text style={s.fieldLabel}>Phone Number <Text style={s.required}>*</Text></Text>
            <View style={[s.inputWrap, focusedField === 'phone' && s.inputWrapFocused]}>
              <Text style={[s.inputIcon, focusedField === 'phone' && s.inputIconFocused]}>◐</Text>
              <TextInput style={s.input} placeholder="03001234567" placeholderTextColor="#c8cdd6" value={phone} onChangeText={setPhone} keyboardType="phone-pad" onFocus={() => setFocusedField('phone')} onBlur={() => setFocusedField(null)} selectionColor="#f43f5e" />
            </View>
          </View>

          <View style={s.fieldWrap}>
            <Text style={s.fieldLabel}>Password <Text style={s.required}>*</Text></Text>
            <View style={[s.inputWrap, focusedField === 'password' && s.inputWrapFocused]}>
              <Text style={[s.inputIcon, focusedField === 'password' && s.inputIconFocused]}>◉</Text>
              <TextInput style={s.input} placeholder="••••••••" placeholderTextColor="#c8cdd6" value={password} onChangeText={setPassword} secureTextEntry onFocus={() => setFocusedField('password')} onBlur={() => setFocusedField(null)} selectionColor="#f43f5e" />
            </View>
          </View>

          {/* Restaurant Form (if owner) */}
          {role === 'restaurant' && showRestaurantForm && (
            <View style={s.restaurantForm}>
              <Text style={s.restaurantFormTitle}>Restaurant Details</Text>
              
              <View style={s.fieldWrap}>
                <Text style={s.fieldLabel}>Restaurant Name <Text style={s.required}>*</Text></Text>
                <TextInput style={s.restaurantInput} placeholder="e.g., Kababjees" placeholderTextColor="#c8cdd6" value={restaurantData.name} onChangeText={(text) => setRestaurantData({...restaurantData, name: text})} />
              </View>

              <View style={s.fieldWrap}>
                <Text style={s.fieldLabel}>Location <Text style={s.required}>*</Text></Text>
                <TextInput style={s.restaurantInput} placeholder="e.g., DHA, Karachi" placeholderTextColor="#c8cdd6" value={restaurantData.location} onChangeText={(text) => setRestaurantData({...restaurantData, location: text})} />
              </View>

              <View style={s.timeRow}>
                <View style={[s.fieldWrap, { flex: 1 }]}>
                  <Text style={s.fieldLabel}>Opening Time</Text>
                  <View style={s.timePicker}>
                    <Text style={s.timePickerText}>{restaurantData.openingTime}</Text>
                  </View>
                </View>
                <View style={[s.fieldWrap, { flex: 1 }]}>
                  <Text style={s.fieldLabel}>Closing Time</Text>
                  <View style={s.timePicker}>
                    <Text style={s.timePickerText}>{restaurantData.closingTime}</Text>
                  </View>
                </View>
              </View>

              <View style={s.fieldWrap}>
                <Text style={s.fieldLabel}>Description (Optional)</Text>
                <TextInput style={[s.restaurantInput, s.textArea]} placeholder="Describe your restaurant..." placeholderTextColor="#c8cdd6" multiline numberOfLines={3} value={restaurantData.description} onChangeText={(text) => setRestaurantData({...restaurantData, description: text})} />
              </View>
            </View>
          )}

          {role === 'restaurant' && !showRestaurantForm && (
            <TouchableOpacity style={s.continueBtn} onPress={handleSignup}>
              <Text style={s.continueBtnText}>Continue →</Text>
            </TouchableOpacity>
          )}

          {(!(role === 'restaurant' && !showRestaurantForm)) && (
            <TouchableOpacity style={[s.btn, loading && s.btnDisabled]} onPress={handleSignup} activeOpacity={0.87} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" size="small" /> : <Text style={s.btnText}>{role === 'restaurant' ? 'Register Restaurant' : 'Create Account'}</Text>}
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
  inner: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 44 },
  brandWrap: { alignItems: 'center', marginBottom: 36 },
  brandMark: { width: 60, height: 60, backgroundColor: '#f43f5e', borderRadius: 18, justifyContent: 'center', alignItems: 'center', marginBottom: 16, shadowColor: '#f43f5e', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.28, shadowRadius: 16, elevation: 10 },
  brandMarkText: { color: '#fff', fontSize: 28, fontWeight: '800' },
  brandName: { fontSize: 24, fontWeight: '800', color: '#0f172a', letterSpacing: -0.4, marginBottom: 6 },
  brandTagline: { fontSize: 14, color: '#94a3b8' },
  form: { backgroundColor: '#fff', borderRadius: 24, padding: 24, borderWidth: 1, borderColor: '#eef0f4', shadowColor: '#64748b', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.07, shadowRadius: 16, elevation: 4, gap: 14 },
  roleWrap: { gap: 7 },
  roleRow: { flexDirection: 'row', gap: 12 },
  roleBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, borderRadius: 12, borderWidth: 1.5, borderColor: '#eef0f4', backgroundColor: '#f8f9fb' },
  roleBtnActive: { backgroundColor: '#fef2f4', borderColor: '#f43f5e' },
  roleIcon: { fontSize: 16, color: '#94a3b8' },
  roleIconActive: { color: '#f43f5e' },
  roleText: { fontSize: 14, fontWeight: '600', color: '#64748b' },
  roleTextActive: { color: '#f43f5e' },
  fieldWrap: { gap: 7 },
  fieldLabel: { fontSize: 12, fontWeight: '600', color: '#64748b', letterSpacing: 0.1 },
  required: { color: '#f43f5e', fontWeight: '700' },
  inputWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f8f9fb', borderRadius: 12, borderWidth: 1.5, borderColor: '#eef0f4', paddingHorizontal: 14, gap: 10 },
  inputWrapFocused: { borderColor: '#f43f5e', backgroundColor: '#fff' },
  inputIcon: { fontSize: 15, color: '#c8cdd6', lineHeight: 20 },
  inputIconFocused: { color: '#f43f5e' },
  input: { flex: 1, fontSize: 15, color: '#0f172a', paddingVertical: Platform.OS === 'ios' ? 14 : 12 },
  restaurantForm: { marginTop: 8, paddingTop: 16, borderTopWidth: 1, borderTopColor: '#eef0f4', gap: 14 },
  restaurantFormTitle: { fontSize: 15, fontWeight: '700', color: '#0f172a', marginBottom: 4 },
  restaurantInput: { backgroundColor: '#f8f9fb', borderRadius: 12, borderWidth: 1.5, borderColor: '#eef0f4', paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: '#0f172a' },
  textArea: { minHeight: 80, textAlignVertical: 'top' },
  timeRow: { flexDirection: 'row', gap: 12 },
  timePicker: { backgroundColor: '#f8f9fb', borderRadius: 12, borderWidth: 1.5, borderColor: '#eef0f4', paddingHorizontal: 14, paddingVertical: 12 },
  timePickerText: { fontSize: 14, color: '#0f172a' },
  continueBtn: { backgroundColor: '#f43f5e', borderRadius: 13, paddingVertical: 15, alignItems: 'center', marginTop: 8 },
  continueBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  btn: { backgroundColor: '#f43f5e', borderRadius: 13, paddingVertical: 15, alignItems: 'center', marginTop: 4, shadowColor: '#f43f5e', shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.28, shadowRadius: 12, elevation: 6 },
  btnDisabled: { backgroundColor: '#fda4af', shadowOpacity: 0 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 28 },
  footerText: { fontSize: 14, color: '#94a3b8' },
  footerLink: { fontSize: 14, color: '#f43f5e', fontWeight: '700' },
})