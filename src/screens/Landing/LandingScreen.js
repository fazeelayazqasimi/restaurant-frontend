import React, { useEffect, useRef } from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet,
  Platform, Animated, Dimensions, StatusBar
} from 'react-native'

const { width, height } = Dimensions.get('window')

export default function LandingScreen({ navigation }) {
  const fadeAnim   = useRef(new Animated.Value(0)).current
  const slideAnim  = useRef(new Animated.Value(40)).current
  const scaleAnim  = useRef(new Animated.Value(0.85)).current
  const slide2Anim = useRef(new Animated.Value(30)).current
  const fade2Anim  = useRef(new Animated.Value(0)).current

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(fadeAnim,  { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(slideAnim, { toValue: 0, duration: 700, useNativeDriver: true }),
        Animated.timing(scaleAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(fade2Anim,  { toValue: 1, duration: 500, useNativeDriver: true }),
        Animated.timing(slide2Anim, { toValue: 0, duration: 500, useNativeDriver: true }),
      ]),
    ]).start()
  }, [])

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor="#f43f5e" />

      {/* Background decoration */}
      <View style={s.bgCircle1} />
      <View style={s.bgCircle2} />
      <View style={s.bgCircle3} />

      {/* Top brand */}
      <Animated.View style={[s.brandRow, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
        <View style={s.brandMark}>
          <Text style={s.brandMarkText}>T</Text>
        </View>
        <Text style={s.brandName}>TableBook</Text>
      </Animated.View>

      {/* Hero */}
      <Animated.View style={[s.hero, { opacity: fadeAnim, transform: [{ translateY: slideAnim }, { scale: scaleAnim }] }]}>
        <View style={s.heroIconWrap}>
          <Text style={s.heroIcon}>🍽</Text>
        </View>
        <Text style={s.heroTitle}>Reserve Your{'\n'}Perfect Table</Text>
        <Text style={s.heroSub}>
          Discover top restaurants and book your spot instantly — no waiting, no hassle.
        </Text>
      </Animated.View>

      {/* Features */}
      <Animated.View style={[s.features, { opacity: fade2Anim, transform: [{ translateY: slide2Anim }] }]}>
        <Feature icon="⚡" text="Instant booking confirmation" />
        <Feature icon="📍" text="Restaurants near you" />
        <Feature icon="📅" text="Easy date & time selection" />
      </Animated.View>

      {/* Buttons */}
      <Animated.View style={[s.btnGroup, { opacity: fade2Anim, transform: [{ translateY: slide2Anim }] }]}>
        <TouchableOpacity
          style={s.btnPrimary}
          activeOpacity={0.88}
          onPress={() => navigation.navigate('Signup')}
        >
          <Text style={s.btnPrimaryText}>Get Started</Text>
          <Text style={s.btnArrow}>→</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={s.btnSecondary}
          activeOpacity={0.88}
          onPress={() => navigation.navigate('Login')}
        >
          <Text style={s.btnSecondaryText}>Sign In</Text>
        </TouchableOpacity>
      </Animated.View>

      <Text style={s.footer}>By continuing, you agree to our Terms & Privacy Policy.</Text>
    </View>
  )
}

function Feature({ icon, text }) {
  return (
    <View style={s.featureRow}>
      <View style={s.featureIconWrap}>
        <Text style={s.featureIcon}>{icon}</Text>
      </View>
      <Text style={s.featureText}>{text}</Text>
    </View>
  )
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#fff8f8',
    paddingHorizontal: 28,
    paddingTop: Platform.OS === 'ios' ? 64 : 48,
    paddingBottom: 40,
    overflow: 'hidden',
  },

  bgCircle1: {
    position: 'absolute', top: -80, right: -80,
    width: 260, height: 260, borderRadius: 130,
    backgroundColor: 'rgba(244,63,94,0.07)',
  },
  bgCircle2: {
    position: 'absolute', bottom: 80, left: -60,
    width: 200, height: 200, borderRadius: 100,
    backgroundColor: 'rgba(244,63,94,0.05)',
  },
  bgCircle3: {
    position: 'absolute', top: height * 0.3, right: -40,
    width: 120, height: 120, borderRadius: 60,
    backgroundColor: 'rgba(244,63,94,0.04)',
  },

  brandRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 48,
  },
  brandMark: {
    width: 36, height: 36, borderRadius: 10, backgroundColor: '#f43f5e',
    justifyContent: 'center', alignItems: 'center',
    shadowColor: '#f43f5e', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 6,
  },
  brandMarkText: { color: '#fff', fontSize: 18, fontWeight: '800' },
  brandName: { fontSize: 18, fontWeight: '800', color: '#0f172a', letterSpacing: -0.3 },

  hero: { alignItems: 'center', marginBottom: 40 },
  heroIconWrap: {
    width: 90, height: 90, borderRadius: 28,
    backgroundColor: '#fef2f4',
    borderWidth: 1.5, borderColor: 'rgba(244,63,94,0.15)',
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#f43f5e', shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12, shadowRadius: 20, elevation: 6,
  },
  heroIcon: { fontSize: 40 },
  heroTitle: {
    fontSize: 34, fontWeight: '800', color: '#0f172a',
    textAlign: 'center', lineHeight: 42, letterSpacing: -0.8, marginBottom: 16,
  },
  heroSub: {
    fontSize: 15, color: '#64748b', textAlign: 'center',
    lineHeight: 23, paddingHorizontal: 8,
  },

  features: { marginBottom: 36, gap: 14 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  featureIconWrap: {
    width: 38, height: 38, borderRadius: 11,
    backgroundColor: '#fef2f4',
    borderWidth: 1, borderColor: 'rgba(244,63,94,0.12)',
    justifyContent: 'center', alignItems: 'center',
  },
  featureIcon: { fontSize: 17 },
  featureText: { fontSize: 14, color: '#334155', fontWeight: '500', flex: 1 },

  btnGroup: { gap: 12, marginBottom: 24 },
  btnPrimary: {
    backgroundColor: '#f43f5e', borderRadius: 14,
    paddingVertical: 16, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', gap: 8,
    shadowColor: '#f43f5e', shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3, shadowRadius: 14, elevation: 8,
  },
  btnPrimaryText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  btnArrow: { color: 'rgba(255,255,255,0.8)', fontSize: 18, lineHeight: 22 },

  btnSecondary: {
    backgroundColor: '#fff', borderRadius: 14,
    paddingVertical: 15, alignItems: 'center',
    borderWidth: 1.5, borderColor: '#eef0f4',
  },
  btnSecondaryText: { color: '#0f172a', fontSize: 16, fontWeight: '600' },

  footer: { fontSize: 11, color: '#b0bec5', textAlign: 'center', lineHeight: 16 },
})