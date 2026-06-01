import React, { useEffect, useRef, useState } from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet, Modal, FlatList,
  Platform, Animated, Dimensions, StatusBar, TextInput, Image
} from 'react-native'

const { width } = Dimensions.get('window')

const C = {
  bg:          '#000000',
  bgCard:      '#111111',
  bgInput:     '#141414',
  border:      '#1e1e1e',
  accent:      '#f04e37',
  white:       '#ffffff',
  textPrimary: '#f0ede8',
  textSecond:  '#8a8580',
  textThird:   '#3a3734',
}

const LOGO = require('../../../assets/mytablelogo.png')

const FONTS = {
  regular:   Platform.select({ ios: 'System', android: 'sans-serif' }),
  semiBold:  Platform.select({ ios: 'System', android: 'sans-serif-medium' }),
  bold:      Platform.select({ ios: 'System', android: 'sans-serif-bold' }),
  extraBold: Platform.select({ ios: 'System', android: 'sans-serif-black' }),
}

const COUNTRIES = [
  { name: 'Pakistan',      flag: '🇵🇰', code: '+92',  digits: 10 },
  { name: 'United States', flag: '🇺🇸', code: '+1',   digits: 10 },
  { name: 'United Kingdom',flag: '🇬🇧', code: '+44',  digits: 10 },
  { name: 'UAE (Dubai)',   flag: '🇦🇪', code: '+971', digits: 9  },
  { name: 'Saudi Arabia',  flag: '🇸🇦', code: '+966', digits: 9  },
]

export default function LandingScreen({ navigation }) {
  const fadeAnim   = useRef(new Animated.Value(0)).current
  const slideAnim  = useRef(new Animated.Value(32)).current
  const fade2Anim  = useRef(new Animated.Value(0)).current
  const slide2Anim = useRef(new Animated.Value(24)).current

  const [selectedCountry, setSelectedCountry] = useState(COUNTRIES[0])
  const [showDropdown, setShowDropdown]       = useState(false)
  const [phone, setPhone]                     = useState('')

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(fadeAnim,  { toValue: 1, duration: 650, useNativeDriver: true }),
        Animated.timing(slideAnim, { toValue: 0, duration: 650, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(fade2Anim,  { toValue: 1, duration: 500, useNativeDriver: true }),
        Animated.timing(slide2Anim, { toValue: 0, duration: 500, useNativeDriver: true }),
      ]),
    ]).start()
  }, [])

  const handleSelectCountry = (country) => {
    setSelectedCountry(country)
    setPhone('')         // reset number when country changes
    setShowDropdown(false)
  }

  const handlePhoneChange = (text) => {
    // only digits, max = country's required length
    const digits = text.replace(/\D/g, '').slice(0, selectedCountry.digits)
    setPhone(digits)
  }

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor={C.bg} />

      {/* ── HERO ── */}
      <Animated.View style={[s.heroBlock, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>

        <View style={s.foodImgWrap}>
          <Image
            source={{ uri: 'https://i.pinimg.com/736x/7f/63/ab/7f63abaafda43c28407b080c1bbe429e.jpg' }}
            style={s.foodImg}
            resizeMode="cover"
          />
        </View>

        <View style={s.logoArea}>
          <Image source={LOGO} style={s.logoImg} resizeMode="contain" />
        </View>

        <Text style={s.heroTitle}>
          {'Discover\n'}
          <Text style={s.heroTitleAccent}>{'Restaurants\n'}</Text>
          {'to Love'}
        </Text>
        <View style={s.accentBar} />
        <Text style={s.heroTag}>Pakistan's premier reservation{'\n'}platform.</Text>

      </Animated.View>

      {/* ── BOTTOM SHEET ── */}
      <Animated.View style={[s.sheet, { opacity: fade2Anim, transform: [{ translateY: slide2Anim }] }]}>

        <Text style={s.sheetHeading}>Let's get you started</Text>
        <Text style={s.sheetSub}>Enter your details to continue</Text>

        {/* Phone row */}
        <View style={s.phoneRow}>

          {/* Country selector */}
          <TouchableOpacity
            style={s.dialCodeBox}
            activeOpacity={0.8}
            onPress={() => setShowDropdown(true)}
          >
            <Text style={s.flagEmoji}>{selectedCountry.flag}</Text>
            <Text style={s.dialCodeText}>{selectedCountry.code}</Text>
            <Text style={s.caret}>▾</Text>
          </TouchableOpacity>

          {/* Number input */}
          <View style={s.phoneInputBox}>
            <TextInput
              style={s.phoneInput}
              placeholder={`${selectedCountry.digits}-digit number`}
              placeholderTextColor={C.textThird}
              keyboardType="phone-pad"
              selectionColor={C.accent}
              returnKeyType="done"
              value={phone}
              onChangeText={handlePhoneChange}
              maxLength={selectedCountry.digits}
            />
          </View>
        </View>

        {/* Digit counter */}
        <Text style={[s.digitHint, phone.length === selectedCountry.digits && s.digitHintDone]}>
          {phone.length} / {selectedCountry.digits} digits
        </Text>

        {/* Divider */}
        <View style={s.dividerRow}>
          <View style={s.dividerLine} />
          <Text style={s.dividerText}>OR</Text>
          <View style={s.dividerLine} />
        </View>

        <TouchableOpacity style={s.emailBtn} activeOpacity={0.85} onPress={() => navigation.navigate('Login')}>
          <Text style={s.emailIcon}>✉</Text>
          <Text style={s.emailBtnText}>Continue with Email</Text>
        </TouchableOpacity>

        <TouchableOpacity style={s.continueBtn} activeOpacity={0.85} onPress={() => navigation.navigate('Login')}>
          <Text style={s.continueBtnText}>Continue</Text>
        </TouchableOpacity>

        <Text style={s.footer}>
          By continuing, you agree to our{' '}
          <Text style={s.footerLink}>Terms</Text>
          {' & '}
          <Text style={s.footerLink}>Privacy Policy</Text>
        </Text>

      </Animated.View>

      {/* ── COUNTRY DROPDOWN MODAL ── */}
      <Modal
        visible={showDropdown}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDropdown(false)}
      >
        <TouchableOpacity style={s.modalOverlay} activeOpacity={1} onPress={() => setShowDropdown(false)}>
          <View style={s.dropdownBox}>
            <Text style={s.dropdownTitle}>Select Country</Text>
            <FlatList
              data={COUNTRIES}
              keyExtractor={(item) => item.code}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[s.countryOption, selectedCountry.code === item.code && s.countryOptionActive]}
                  onPress={() => handleSelectCountry(item)}
                  activeOpacity={0.75}
                >
                  <Text style={s.countryFlag}>{item.flag}</Text>
                  <Text style={s.countryName}>{item.name}</Text>
                  <Text style={s.countryCode}>{item.code}</Text>
                  {selectedCountry.code === item.code && (
                    <Text style={s.checkmark}>✓</Text>
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>

    </View>
  )
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: C.bg,
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 56 : 40,
  },

  // Hero
  heroBlock: {
    paddingHorizontal: 28,
    paddingBottom: 28,
  },
  foodImgWrap: {
    position: 'absolute',
    top: 0, right: 0,
    width: 180,
    height: '100%',
    borderLeftWidth: 1.5,
    borderBottomWidth: 1.5,
    borderColor: C.accent,
    borderBottomLeftRadius: 24,
    overflow: 'hidden',
  },
  foodImg: { width: '100%', height: '100%' },
  logoArea: { marginBottom: 28, zIndex: 2 },
  logoImg: { width: 150, height: 150 },
  heroTitle: {
    fontSize: 34, fontFamily: FONTS.extraBold, fontWeight: '900',
    color: C.textPrimary, lineHeight: 42, letterSpacing: -0.5,
    zIndex: 2, maxWidth: width * 0.52,
  },
  heroTitleAccent: { color: C.accent, fontFamily: FONTS.extraBold, fontWeight: '900' },
  accentBar: { width: 40, height: 3, backgroundColor: C.accent, marginTop: 12, marginBottom: 12 },
  heroTag: { fontSize: 13, color: '#b0aba6', lineHeight: 20 },

  // Sheet
  sheet: {
    backgroundColor: C.bgCard,
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    paddingHorizontal: 24, paddingTop: 24,
    paddingBottom: Platform.OS === 'ios' ? 36 : 28,
    gap: 10,
  },
  sheetHeading: { fontSize: 16, fontFamily: FONTS.bold, fontWeight: '700', color: C.textPrimary },
  sheetSub: { fontSize: 12, color: C.textSecond, marginTop: -4, marginBottom: 2 },

  // Phone row
  phoneRow: { flexDirection: 'row', gap: 10 },
  dialCodeBox: {
    backgroundColor: C.bgInput, borderRadius: 12,
    borderWidth: 1, borderColor: C.border,
    paddingHorizontal: 12, flexDirection: 'row',
    alignItems: 'center', gap: 6, minWidth: 100,
  },
  flagEmoji: { fontSize: 16 },
  dialCodeText: { color: C.textPrimary, fontSize: 14, fontWeight: '600', paddingVertical: 14 },
  caret: { color: C.textSecond, fontSize: 10 },
  phoneInputBox: {
    flex: 1, backgroundColor: C.bgInput, borderRadius: 12,
    borderWidth: 1, borderColor: C.border, paddingHorizontal: 16, justifyContent: 'center',
  },
  phoneInput: { color: C.textPrimary, fontSize: 14, paddingVertical: 14 },

  // Digit hint
  digitHint: { fontSize: 10, color: C.textThird, textAlign: 'right', marginTop: -4 },
  digitHintDone: { color: C.accent },

  // Divider
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dividerLine: { flex: 1, height: 1, backgroundColor: C.border },
  dividerText: { color: C.textThird, fontSize: 10, fontWeight: '700', letterSpacing: 1.4 },

  // Email btn
  emailBtn: {
    backgroundColor: C.bgCard, borderRadius: 12, borderWidth: 1,
    borderColor: C.border, paddingVertical: 15,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
  },
  emailIcon: { color: C.textSecond, fontSize: 15 },
  emailBtnText: { color: C.textPrimary, fontSize: 14, fontWeight: '700' },

  // Continue btn
  continueBtn: {
    backgroundColor: C.accent, borderRadius: 12,
    paddingVertical: 16, alignItems: 'center', justifyContent: 'center',
  },
  continueBtnText: { color: C.white, fontSize: 15, fontWeight: '700', letterSpacing: 0.2 },

  // Footer
  footer: { fontSize: 11, color: C.textThird, textAlign: 'center', lineHeight: 17 },
  footerLink: { color: C.textSecond, textDecorationLine: 'underline' },

  // Modal
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  dropdownBox: {
    backgroundColor: '#181818',
    borderTopLeftRadius: 20, borderTopRightRadius: 20,
    paddingTop: 16, paddingBottom: Platform.OS === 'ios' ? 34 : 20,
    borderTopWidth: 0.5, borderColor: '#2a2a2a',
  },
  dropdownTitle: {
    color: C.textSecond, fontSize: 11, fontWeight: '700',
    letterSpacing: 1.2, textAlign: 'center', marginBottom: 8,
  },
  countryOption: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 24, paddingVertical: 14,
    borderBottomWidth: 0.5, borderBottomColor: '#1e1e1e',
    gap: 12,
  },
  countryOptionActive: { backgroundColor: '#1a1010' },
  countryFlag: { fontSize: 22 },
  countryName: { flex: 1, color: C.textPrimary, fontSize: 14, fontWeight: '500' },
  countryCode: { color: C.textSecond, fontSize: 13 },
  checkmark: { color: C.accent, fontSize: 14, fontWeight: '700' },
})