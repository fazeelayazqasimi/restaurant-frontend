import React, { useEffect, useRef } from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet,
  Platform, Animated, Dimensions, StatusBar, TextInput, Svg, Circle, Path
} from 'react-native'

const { width, height } = Dimensions.get('window')

const C = {
  bg:         '#000000',
  bgCard:     '#111111',
  bgInput:    '#141414',
  border:     '#1e1e1e',
  accent:     '#f04e37',
  white:      '#ffffff',
  textPrimary:'#f0ede8',
  textSecond: '#8a8580',
  textThird:  '#3a3734',
}

// Simple SVG-style logo using View shapes (no external deps)
function Logo({ size = 32 }) {
  return (
    <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}>
      {/* Fork */}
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
      {/* Knife */}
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

export default function LandingScreen({ navigation }) {
  const fadeAnim   = useRef(new Animated.Value(0)).current
  const slideAnim  = useRef(new Animated.Value(32)).current
  const fade2Anim  = useRef(new Animated.Value(0)).current
  const slide2Anim = useRef(new Animated.Value(24)).current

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

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor={C.bg} />

      <Animated.View style={[s.heroBlock, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>

        {/* Logo + Brand */}
        <View style={s.logoRow}>
          <Logo size={36} />
          <View style={s.brandText}>
            <Text style={s.brandName}>My Table</Text>
            <Text style={s.brandTagline}>Pakistans premier reservation platform</Text>
          </View>
        </View>

        <Text style={s.heroTitle}>Discover{'\n'}Restaurants{'\n'}to Love</Text>

      </Animated.View>

      <Animated.View style={[s.sheet, { opacity: fade2Anim, transform: [{ translateY: slide2Anim }] }]}>
        <Text style={s.sheetLabel}>Log In or Sign Up to get started:</Text>

        <View style={s.phoneRow}>
          <View style={s.dialCodeBox}>
            <TextInput
              style={s.dialCodeInput}
              placeholder="+1"
              placeholderTextColor={C.textSecond}
              keyboardType="phone-pad"
              selectionColor={C.accent}
              maxLength={4}
            />
          </View>
          <View style={s.phoneInputBox}>
            <TextInput
              style={s.phoneInput}
              placeholder="Mobile number"
              placeholderTextColor={C.textSecond}
              keyboardType="phone-pad"
              selectionColor={C.accent}
              returnKeyType="done"
              onSubmitEditing={() => navigation.navigate('Login')}
            />
          </View>
        </View>

        <View style={s.dividerRow}>
          <View style={s.dividerLine} />
          <Text style={s.dividerText}>OR</Text>
          <View style={s.dividerLine} />
        </View>

        <TouchableOpacity
          style={s.emailBtn}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('Login')}
        >
          <View style={s.mailIcon}>
            <View style={s.mailEnvelope} />
            <View style={s.mailFlapLeft} />
            <View style={s.mailFlapRight} />
          </View>
          <Text style={s.emailBtnText}>Continue with Email</Text>
        </TouchableOpacity>

        <Text style={s.footer}>
          By continuing, you agree to our{' '}
          <Text style={s.footerLink}>Terms</Text>
          {' & '}
          <Text style={s.footerLink}>Privacy Policy</Text>
        </Text>
      </Animated.View>
    </View>
  )
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: C.bg,
    paddingHorizontal: 28,
    paddingTop: Platform.OS === 'ios' ? 72 : 56,
    paddingBottom: 40,
    justifyContent: 'space-between',
  },

  heroBlock: {
    flex: 1,
    justifyContent: 'flex-start',
    paddingTop: 8,
  },

  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 36,
  },
  brandText: {
    gap: 2,
  },
  brandName: {
    fontSize: 18,
    fontWeight: '900',
    color: C.textPrimary,
    letterSpacing: 3,
  },
  brandTagline: {
    fontSize: 11,
    color: C.textSecond,
    letterSpacing: 0.8,
    fontStyle: 'italic',
  },

  heroTitle: {
    fontSize: 36,
    fontWeight: '800',
    color: C.textPrimary,
    lineHeight: 44,
    letterSpacing: -0.8,
    marginBottom: 28,
  },

  sheet: {
    gap: 14,
  },
  sheetLabel: {
    fontSize: 14,
    color: C.textSecond,
    marginBottom: 2,
    fontWeight: '400',
  },

  phoneRow: {
    flexDirection: 'row',
    gap: 10,
  },
  dialCodeBox: {
    backgroundColor: C.bgInput,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 12,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 62,
  },
  dialCodeInput: {
    color: C.textPrimary,
    fontSize: 15,
    fontWeight: '600',
    paddingVertical: 16,
    textAlign: 'center',
    minWidth: 38,
  },
  phoneInputBox: {
    flex: 1,
    backgroundColor: C.bgInput,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  phoneInput: {
    color: C.textPrimary,
    fontSize: 15,
    paddingVertical: 16,
  },

  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 2,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: C.border,
  },
  dividerText: {
    color: C.textThird,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1.2,
  },

  emailBtn: {
    backgroundColor: C.bgCard,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    paddingVertical: 17,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  emailBtnText: {
    color: C.textPrimary,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.1,
  },

  mailIcon: {
    width: 20,
    height: 14,
    position: 'relative',
  },
  mailEnvelope: {
    position: 'absolute',
    top: 0, left: 0,
    width: 20,
    height: 14,
    borderRadius: 3,
    borderWidth: 1.5,
    borderColor: C.textPrimary,
  },
  mailFlapLeft: {
    position: 'absolute',
    top: 0, left: 0,
    width: 10,
    height: 8,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: C.textPrimary,
    transform: [{ skewY: '30deg' }, { translateY: -2 }],
  },
  mailFlapRight: {
    position: 'absolute',
    top: 0, right: 0,
    width: 10,
    height: 8,
    borderLeftWidth: 1,
    borderBottomWidth: 1,
    borderColor: C.textPrimary,
    transform: [{ skewY: '-30deg' }, { translateY: -2 }],
  },

  footer: {
    fontSize: 11,
    color: C.textThird,
    textAlign: 'center',
    lineHeight: 17,
    marginTop: 4,
  },
  footerLink: {
    color: C.textSecond,
    textDecorationLine: 'underline',
  },
})