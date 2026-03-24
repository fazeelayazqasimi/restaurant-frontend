import React, { useState, useEffect, useRef } from 'react'
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  Dimensions, Animated, Platform, StatusBar, ActivityIndicator
} from 'react-native'
import api from '../../services/api'

const { width: W, height: H } = Dimensions.get('window')

const SLIDES = [
  {
    id: '1',
    tag:   'Restaurant Booking',
    title: 'Reserve the\nPerfect Table',
    sub:   'Discover top restaurants and book your seat in seconds.',
    bg:    '#f43f5e',
  },
  {
    id: '2',
    tag:   'Discover & Explore',
    title: 'Find New\nFlavors',
    sub:   'Hundreds of curated restaurants, all in one place.',
    bg:    '#0f172a',
  },
  {
    id: '3',
    tag:   'Quick Reserve',
    title: 'Your Night,\nYour Way.',
    sub:   'Fast bookings, instant confirmations, zero hassle.',
    bg:    '#7c2d3a',
  },
]

export default function LandingScreen({ navigation }) {
  const [activeSlide, setActiveSlide] = useState(0)
  const [restaurants, setRestaurants] = useState([])
  const [loadingRest, setLoadingRest] = useState(true)
  const [totalCount, setTotalCount]   = useState(0)

  const sliderRef = useRef(null)
  const fadeAnim  = useRef(new Animated.Value(0)).current
  const riseAnim  = useRef(new Animated.Value(24)).current

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.timing(riseAnim, { toValue: 0, duration: 700, useNativeDriver: true }),
    ]).start()
  }, [])

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide(prev => {
        const next = (prev + 1) % SLIDES.length
        sliderRef.current?.scrollTo({ x: next * W, animated: true })
        return next
      })
    }, 3800)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    const fetchRestaurants = async () => {
      try {
        const res = await api.get('/restaurants')
        const list = res.data.restaurants || []
        setRestaurants(list.slice(0, 6))
        setTotalCount(list.length)
      } catch (err) {
        console.error('Landing fetch error:', err)
      } finally {
        setLoadingRest(false)
      }
    }
    fetchRestaurants()
  }, [])

  const onSlideScroll = e => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / W)
    setActiveSlide(idx)
  }

  const goTo = screen => navigation.navigate(screen)

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor={SLIDES[activeSlide].bg} />

      <ScrollView showsVerticalScrollIndicator={false} bounces={false}>

        {/* ══ HERO SLIDER ══ */}
        <View>
          <ScrollView
            ref={sliderRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={onSlideScroll}
            scrollEventThrottle={16}
            style={{ height: H * 0.72 }}
          >
            {SLIDES.map((slide, i) => (
              <View key={slide.id} style={[s.slide, { backgroundColor: slide.bg, width: W }]}>

                {/* Decorative rings */}
                <View style={s.ring1} />
                <View style={s.ring2} />
                <View style={s.ring3} />

                {/* Navbar */}
                <View style={s.navbar}>
                  <View style={s.navBrand}>
                    <View style={[s.navMark, { backgroundColor: i === 0 ? 'rgba(0,0,0,0.18)' : '#f43f5e' }]}>
                      <Text style={s.navMarkT}>T</Text>
                    </View>
                    <Text style={s.navBrandText}>TableBook</Text>
                  </View>
                  <TouchableOpacity style={s.navBtn} onPress={() => goTo('Login')}>
                    <Text style={s.navBtnText}>Sign in</Text>
                  </TouchableOpacity>
                </View>

                {/* Slide text */}
                <View style={s.slideContent}>
                  <View style={s.slidePill}>
                    <Text style={s.slidePillText}>{slide.tag}</Text>
                  </View>
                  <Text style={s.slideTitle}>{slide.title}</Text>
                  <Text style={s.slideSub}>{slide.sub}</Text>
                </View>

              </View>
            ))}
          </ScrollView>

          {/* Dots */}
          <View style={s.dotsRow}>
            {SLIDES.map((_, i) => (
              <TouchableOpacity
                key={i}
                onPress={() => {
                  sliderRef.current?.scrollTo({ x: i * W, animated: true })
                  setActiveSlide(i)
                }}
              >
                <View style={[s.dot, activeSlide === i && s.dotActive]} />
              </TouchableOpacity>
            ))}
          </View>

          {/* CTA buttons */}
          <Animated.View style={[s.ctaPanel, { opacity: fadeAnim, transform: [{ translateY: riseAnim }] }]}>
            <TouchableOpacity style={s.ctaPrimary} activeOpacity={0.87} onPress={() => goTo('Signup')}>
              <Text style={s.ctaPrimaryText}>Get Started</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.ctaOutline} activeOpacity={0.87} onPress={() => goTo('Login')}>
              <Text style={s.ctaOutlineText}>Sign In</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>

        {/* ══ STATS ══ */}
        <View style={s.statsRow}>
          <View style={s.statItem}>
            <Text style={s.statVal}>{loadingRest ? '—' : `${totalCount}+`}</Text>
            <Text style={s.statLbl}>Restaurants</Text>
          </View>
          <View style={s.statDivider} />
          <View style={s.statItem}>
            <Text style={s.statVal}>12k+</Text>
            <Text style={s.statLbl}>Bookings</Text>
          </View>
          <View style={s.statDivider} />
          <View style={s.statItem}>
            <Text style={s.statVal}>4.8</Text>
            <Text style={s.statLbl}>Avg Rating</Text>
          </View>
        </View>

        {/* ══ ABOUT ══ */}
        <View style={s.section}>
          <View style={s.eyebrow}>
            <View style={s.eyebrowDash} />
            <Text style={s.eyebrowText}>About TableBook</Text>
          </View>
          <Text style={s.sectionTitle}>Dining made{'\n'}effortless.</Text>
          <Text style={s.sectionBody}>
            TableBook connects food lovers with the best restaurants in the city. Browse, check availability, and lock in your reservation — all before you leave home.
          </Text>

          <View style={s.featGrid}>
            {[
              { icon: '◈', title: 'Instant Booking',   desc: 'Confirm your table in under 30 seconds.'  },
              { icon: '◉', title: 'Curated Picks',     desc: 'Every restaurant reviewed and approved.'  },
              { icon: '◎', title: 'Live Availability', desc: 'Real-time slots — never get turned away.' },
              { icon: '◐', title: 'Easy Management',   desc: 'Modify or cancel bookings anytime.'       },
            ].map(f => (
              <View key={f.title} style={s.featTile}>
                <Text style={s.featIcon}>{f.icon}</Text>
                <Text style={s.featTitle}>{f.title}</Text>
                <Text style={s.featDesc}>{f.desc}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* ══ RESTAURANTS (live) ══ */}
        <View style={s.section}>
          <View style={s.eyebrow}>
            <View style={s.eyebrowDash} />
            <Text style={s.eyebrowText}>Featured</Text>
          </View>
          <View style={s.sectionHeaderRow}>
            <Text style={s.sectionTitle}>Top Restaurants</Text>
            <TouchableOpacity onPress={() => goTo('Login')}>
              <Text style={s.seeAll}>See all  →</Text>
            </TouchableOpacity>
          </View>

          {loadingRest ? (
            <View style={s.loadingRow}>
              <ActivityIndicator color="#f43f5e" size="small" />
              <Text style={s.loadingText}>Loading restaurants</Text>
            </View>
          ) : restaurants.length === 0 ? (
            <Text style={s.emptyText}>No restaurants yet.</Text>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingTop: 20, paddingBottom: 4, gap: 12 }}
            >
              {restaurants.map(r => (
                <TouchableOpacity
                  key={r.id}
                  style={s.rCard}
                  activeOpacity={0.9}
                  onPress={() => goTo('Login')}
                >
                  <View style={s.rCardImg}>
                    <Text style={s.rCardLetter}>{r.name?.charAt(0) ?? 'R'}</Text>
                    <View style={s.rCardTimePill}>
                      <Text style={s.rCardTimeText}>{r.openingTime} — {r.closingTime}</Text>
                    </View>
                  </View>
                  <View style={s.rCardBody}>
                    <Text style={s.rCardName} numberOfLines={1}>{r.name}</Text>
                    <Text style={s.rCardLocation} numberOfLines={1}>◎  {r.location}</Text>
                    {r.description ? (
                      <Text style={s.rCardDesc} numberOfLines={2}>{r.description}</Text>
                    ) : null}
                    <View style={s.rCardBtn}>
                      <Text style={s.rCardBtnText}>Reserve  →</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>

        {/* ══ JOIN CTA ══ */}
        <View style={s.section}>
          <View style={s.joinCard}>
            <View style={s.joinDeco1} />
            <View style={s.joinDeco2} />
            <Text style={s.joinTitle}>Ready to book{'\n'}your table?</Text>
            <Text style={s.joinSub}>Create a free account and start exploring.</Text>
            <TouchableOpacity style={s.joinBtn} activeOpacity={0.87} onPress={() => goTo('Signup')}>
              <Text style={s.joinBtnText}>Create Free Account</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => goTo('Login')}>
              <Text style={s.joinSignIn}>Already have an account?  Sign in</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ══ FOOTER ══ */}
        <View style={s.footer}>
          <View style={s.footerMark}>
            <Text style={s.footerMarkT}>T</Text>
          </View>
          <Text style={s.footerBrand}>TableBook</Text>
          <Text style={s.footerSub}>Reserve your seat, every time.</Text>
        </View>

      </ScrollView>
    </View>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f5f4f0' },

  // Slide
  slide: { height: H * 0.72, justifyContent: 'space-between', paddingBottom: 90, overflow: 'hidden' },

  ring1: {
    position: 'absolute', width: W * 1.1, height: W * 1.1, borderRadius: W * 0.55,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)', top: -W * 0.32, right: -W * 0.28,
  },
  ring2: {
    position: 'absolute', width: W * 0.78, height: W * 0.78, borderRadius: W * 0.39,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)', top: -W * 0.08, right: -W * 0.08,
  },
  ring3: {
    position: 'absolute', width: W * 0.44, height: W * 0.44, borderRadius: W * 0.22,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.04)', top: W * 0.12, right: W * 0.06,
  },

  navbar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 58 : 38, paddingHorizontal: 24,
  },
  navBrand:     { flexDirection: 'row', alignItems: 'center', gap: 10 },
  navMark:      { width: 34, height: 34, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  navMarkT:     { color: '#fff', fontSize: 17, fontWeight: '800' },
  navBrandText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  navBtn: {
    paddingHorizontal: 16, paddingVertical: 7, borderRadius: 99,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)',
  },
  navBtnText: { color: '#fff', fontSize: 13, fontWeight: '500' },

  slideContent: { paddingHorizontal: 28, paddingBottom: 20 },
  slidePill: {
    alignSelf: 'flex-start', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)',
    borderRadius: 99, paddingHorizontal: 13, paddingVertical: 5, marginBottom: 18,
  },
  slidePillText: { color: 'rgba(255,255,255,0.75)', fontSize: 11, letterSpacing: 0.3 },
  slideTitle: {
    fontSize: 40, fontWeight: '800', color: '#fff',
    lineHeight: 48, letterSpacing: -0.8, marginBottom: 14,
  },
  slideSub: { fontSize: 15, color: 'rgba(255,255,255,0.7)', lineHeight: 22, maxWidth: W * 0.72 },

  dotsRow: {
    position: 'absolute', bottom: 90, left: 0, right: 0,
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6,
  },
  dot:       { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.3)' },
  dotActive: { width: 22, backgroundColor: '#fff' },

  ctaPanel: {
    flexDirection: 'row', gap: 10,
    paddingHorizontal: 20, paddingTop: 18, paddingBottom: 18,
    backgroundColor: '#f5f4f0',
    borderTopLeftRadius: 26, borderTopRightRadius: 26,
    marginTop: -24,
  },
  ctaPrimary: {
    flex: 1, backgroundColor: '#f43f5e', borderRadius: 13,
    paddingVertical: 15, alignItems: 'center',
    shadowColor: '#f43f5e', shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3, shadowRadius: 12, elevation: 6,
  },
  ctaPrimaryText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  ctaOutline: {
    flex: 1, borderRadius: 13, paddingVertical: 15, alignItems: 'center',
    borderWidth: 1.5, borderColor: '#e2e4e8', backgroundColor: '#fff',
  },
  ctaOutlineText: { color: '#0f172a', fontSize: 15, fontWeight: '600' },

  // Stats
  statsRow: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff',
    marginHorizontal: 20, marginTop: 4, borderRadius: 18, paddingVertical: 20,
    borderWidth: 1, borderColor: '#eef0f4',
    shadowColor: '#94a3b8', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07, shadowRadius: 8, elevation: 2,
  },
  statItem:    { flex: 1, alignItems: 'center', gap: 4 },
  statVal:     { fontSize: 24, fontWeight: '800', color: '#0f172a', letterSpacing: -0.4 },
  statLbl:     { fontSize: 11, color: '#94a3b8', letterSpacing: 0.2 },
  statDivider: { width: 1, height: 32, backgroundColor: '#eef0f4' },

  // Section
  section: { paddingHorizontal: 20, paddingTop: 44 },
  eyebrow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14 },
  eyebrowDash: { width: 24, height: 2.5, backgroundColor: '#f43f5e', borderRadius: 2 },
  eyebrowText: { fontSize: 11, fontWeight: '700', color: '#f43f5e', letterSpacing: 0.2, textTransform: 'uppercase' },
  sectionTitle: { fontSize: 30, fontWeight: '800', color: '#0f172a', letterSpacing: -0.5, lineHeight: 36, marginBottom: 12 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  sectionBody: { fontSize: 15, color: '#64748b', lineHeight: 23 },
  seeAll: { fontSize: 13, color: '#f43f5e', fontWeight: '600', marginBottom: 4 },

  // Features
  featGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 24 },
  featTile: {
    width: (W - 52) / 2, backgroundColor: '#fff',
    borderRadius: 16, padding: 18, borderWidth: 1, borderColor: '#eef0f4', gap: 8,
  },
  featIcon:  { fontSize: 22, color: '#f43f5e' },
  featTitle: { fontSize: 14, fontWeight: '700', color: '#0f172a' },
  featDesc:  { fontSize: 12, color: '#94a3b8', lineHeight: 17 },

  // Loading / empty
  loadingRow:  { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 32, justifyContent: 'center' },
  loadingText: { fontSize: 13, color: '#94a3b8' },
  emptyText:   { fontSize: 13, color: '#94a3b8', paddingVertical: 32, textAlign: 'center' },

  // Restaurant card
  rCard: {
    width: W * 0.62, backgroundColor: '#fff', borderRadius: 20, overflow: 'hidden',
    borderWidth: 1, borderColor: '#eef0f4',
    shadowColor: '#64748b', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07, shadowRadius: 8, elevation: 2,
  },
  rCardImg: {
    height: 110, backgroundColor: '#fef2f4',
    justifyContent: 'center', alignItems: 'center', position: 'relative',
  },
  rCardLetter: { fontSize: 48, fontWeight: '800', color: 'rgba(244,63,94,0.2)', letterSpacing: -1 },
  rCardTimePill: {
    position: 'absolute', bottom: 9, right: 10,
    backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 99,
    paddingHorizontal: 9, paddingVertical: 4,
    borderWidth: 1, borderColor: '#eef0f4',
  },
  rCardTimeText: { fontSize: 10, color: '#64748b', fontWeight: '600' },
  rCardBody:     { padding: 14, gap: 5 },
  rCardName:     { fontSize: 15, fontWeight: '700', color: '#0f172a', letterSpacing: -0.1 },
  rCardLocation: { fontSize: 12, color: '#94a3b8' },
  rCardDesc:     { fontSize: 12, color: '#b0bec5', lineHeight: 17 },
  rCardBtn: {
    backgroundColor: '#f43f5e', borderRadius: 9,
    paddingVertical: 9, alignItems: 'center', marginTop: 6,
  },
  rCardBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },

  // Join
  joinCard: {
    backgroundColor: '#f43f5e', borderRadius: 24, padding: 30,
    overflow: 'hidden', alignItems: 'center',
    shadowColor: '#f43f5e', shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3, shadowRadius: 24, elevation: 12,
  },
  joinDeco1: {
    position: 'absolute', width: 220, height: 220, borderRadius: 110,
    backgroundColor: 'rgba(255,255,255,0.08)', top: -60, right: -60,
  },
  joinDeco2: {
    position: 'absolute', width: 150, height: 150, borderRadius: 75,
    backgroundColor: 'rgba(255,255,255,0.06)', bottom: -40, left: -40,
  },
  joinTitle: {
    fontSize: 30, fontWeight: '800', color: '#fff',
    textAlign: 'center', letterSpacing: -0.5, lineHeight: 36, marginBottom: 10,
  },
  joinSub: { fontSize: 14, color: 'rgba(255,255,255,0.72)', textAlign: 'center', lineHeight: 20, marginBottom: 26 },
  joinBtn: {
    backgroundColor: '#fff', borderRadius: 13, paddingVertical: 15,
    width: '100%', alignItems: 'center', marginBottom: 16,
  },
  joinBtnText: { color: '#f43f5e', fontSize: 15, fontWeight: '700' },
  joinSignIn:  { color: 'rgba(255,255,255,0.72)', fontSize: 13 },

  // Footer
  footer: { alignItems: 'center', paddingVertical: 44, gap: 8 },
  footerMark: {
    width: 38, height: 38, backgroundColor: '#f43f5e',
    borderRadius: 11, justifyContent: 'center', alignItems: 'center', marginBottom: 4,
  },
  footerMarkT: { color: '#fff', fontSize: 20, fontWeight: '800' },
  footerBrand: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  footerSub:   { fontSize: 12, color: '#94a3b8', letterSpacing: 0.2 },
})