import React, { useEffect, useRef } from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet,
  Platform, Animated, Dimensions, StatusBar, TextInput
} from 'react-native'

const { width, height } = Dimensions.get('window')

// ─── Design tokens ────────────────────────────────────────────────────────────
const C = {
  bg:         '#1a1a1a',
  bgCard:     '#242424',
  bgInput:    '#2a2a2a',
  border:     '#2e2e2e',
  accent:     '#f04e37',
  white:      '#ffffff',
  textPrimary:'#f0ede8',
  textSecond: '#8a8580',
  textThird:  '#4a4744',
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

      {/* ── Hero text block ── */}
      <Animated.View style={[s.heroBlock, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
        <Text style={s.heroTitle}>Discover{'\n'}Restaurants{'\n'}to Love</Text>

        {/* RESY badge + tagline row */}
        <View style={s.badgeRow}>
          <View style={s.resyBadge}>
            <Text style={s.resyBadgeText}>SEATLY</Text>
          </View>
          <Text style={s.tagline}>Right this way</Text>
        </View>
      </Animated.View>

      {/* ── Bottom sheet ── */}
      <Animated.View style={[s.sheet, { opacity: fade2Anim, transform: [{ translateY: slide2Anim }] }]}>
        <Text style={s.sheetLabel}>Log In or Sign Up to get started:</Text>

        {/* Phone input row */}
        <View style={s.phoneRow}>
          <TouchableOpacity style={s.dialCodeBox} activeOpacity={0.75}>
            <Text style={s.dialCodeText}>+1</Text>
          </TouchableOpacity>
          <View style={s.phoneInputBox}>
            <TextInput
              style={s.phoneInput}
              placeholder="Mobile number"
              placeholderTextColor={C.textSecond}
              keyboardType="phone-pad"
              selectionColor={C.accent}
            />
          </View>
        </View>

        {/* OR divider */}
        <View style={s.dividerRow}>
          <View style={s.dividerLine} />
          <Text style={s.dividerText}>OR</Text>
          <View style={s.dividerLine} />
        </View>

        {/* Continue with Email */}
        <TouchableOpacity
          style={s.emailBtn}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('Login')}
        >
          {/* Mail icon drawn with Views */}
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

  // ── Hero ──────────────────────────────────────────────────────────────────
  heroBlock: {
    flex: 1,
    justifyContent: 'flex-start',
    paddingTop: 8,
  },
  heroTitle: {
    fontSize: 44,
    fontWeight: '800',
    color: C.textPrimary,
    lineHeight: 52,
    letterSpacing: -1,
    marginBottom: 28,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  resyBadge: {
    backgroundColor: C.accent,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 4,
  },
  resyBadgeText: {
    color: C.white,
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 1.6,
  },
  tagline: {
    color: C.accent,
    fontSize: 22,
    fontStyle: 'italic',
    fontWeight: '400',
    letterSpacing: 0.2,
  },

  // ── Bottom sheet ──────────────────────────────────────────────────────────
  sheet: {
    gap: 14,
  },
  sheetLabel: {
    fontSize: 14,
    color: C.textSecond,
    marginBottom: 2,
    fontWeight: '400',
  },

  // Phone row
  phoneRow: {
    flexDirection: 'row',
    gap: 10,
  },
  dialCodeBox: {
    backgroundColor: C.bgInput,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 16,
    paddingVertical: 16,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 62,
  },
  dialCodeText: {
    color: C.textPrimary,
    fontSize: 15,
    fontWeight: '600',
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

  // OR divider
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

  // Email button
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

  // Mail icon (drawn with Views — no emoji)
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

  // Footer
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