import React, { useState, useEffect } from 'react'
import { NavigationContainer } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { Text, ActivityIndicator, View, StyleSheet, Platform } from 'react-native'

import LandingScreen            from '../screens/Landing/LandingScreen'
import LoginScreen              from '../screens/Auth/LoginScreen'
import SignupScreen             from '../screens/Auth/SignupScreen'
import HomeScreen               from '../screens/Home/HomeScreen'
import RestaurantDetailScreen   from '../screens/Restaurant/RestaurantDetailScreen'
import RestaurantBookingsScreen from '../screens/Restaurant/RestaurantBookingsScreen'
import ReservationScreen        from '../screens/Reservation/ReservationScreen'
import MyBookingsScreen         from '../screens/Reservation/MyBookingsScreen'
import ProfileScreen            from '../screens/Profile/ProfileScreen'

import { getToken, getUser, onAuthChange } from '../store/authStore'

const Stack = createNativeStackNavigator()
const Tab   = createBottomTabNavigator()

const C = {
  bg:         '#1a1a1a',
  bgCard:     '#242424',
  border:     '#2e2e2e',
  accent:     '#f04e37',
  white:      '#ffffff',
  textPrimary:'#f0ede8',
  textSecond: '#8a8580',
  textThird:  '#4a4744',
}

// ── Tab icons drawn with Views — no emoji, no library ─────────────────────────

function ExploreIcon({ active }) {
  const c = active ? C.accent : C.textThird
  return (
    <View style={{ width: 22, height: 22, justifyContent: 'center', alignItems: 'center' }}>
      {/* simple compass / location pin shape */}
      <View style={{ width: 16, height: 16, borderRadius: 8, borderWidth: 1.5, borderColor: c }} />
      <View style={{ position: 'absolute', bottom: 0, width: 2, height: 6, backgroundColor: c, borderRadius: 1 }} />
    </View>
  )
}

function BookingsIcon({ active }) {
  const c = active ? C.accent : C.textThird
  return (
    <View style={{ width: 22, height: 22, justifyContent: 'center', alignItems: 'center', gap: 3 }}>
      {/* three horizontal lines = list */}
      <View style={{ width: 16, height: 1.5, backgroundColor: c, borderRadius: 1 }} />
      <View style={{ width: 12, height: 1.5, backgroundColor: c, borderRadius: 1 }} />
      <View style={{ width: 16, height: 1.5, backgroundColor: c, borderRadius: 1 }} />
    </View>
  )
}

function ProfileIcon({ active }) {
  const c = active ? C.accent : C.textThird
  return (
    <View style={{ width: 22, height: 22, justifyContent: 'center', alignItems: 'center' }}>
      {/* head */}
      <View style={{ position: 'absolute', top: 1, width: 9, height: 9, borderRadius: 4.5, borderWidth: 1.5, borderColor: c }} />
      {/* shoulders arc */}
      <View style={{ position: 'absolute', bottom: 0, width: 16, height: 8, borderTopLeftRadius: 8, borderTopRightRadius: 8, borderWidth: 1.5, borderColor: c, borderBottomWidth: 0 }} />
    </View>
  )
}

// ── Tab bar config ─────────────────────────────────────────────────────────────

const tabScreenOptions = {
  headerShown: false,
  tabBarActiveTintColor:   C.accent,
  tabBarInactiveTintColor: C.textThird,
  tabBarStyle: {
    backgroundColor: C.bgCard,
    borderTopWidth: 1,
    borderTopColor: C.border,
    height: Platform.OS === 'ios' ? 84 : 64,
    paddingBottom: Platform.OS === 'ios' ? 24 : 8,
    paddingTop: 8,
  },
  tabBarLabelStyle: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
}

function UserTabs() {
  return (
    <Tab.Navigator screenOptions={tabScreenOptions}>
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarLabel: 'Explore',
          tabBarIcon: ({ focused }) => <ExploreIcon active={focused} />,
        }}
      />
      <Tab.Screen
        name="MyBookings"
        component={MyBookingsScreen}
        options={{
          tabBarLabel: 'Bookings',
          tabBarIcon: ({ focused }) => <BookingsIcon active={focused} />,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarLabel: 'Profile',
          tabBarIcon: ({ focused }) => <ProfileIcon active={focused} />,
        }}
      />
    </Tab.Navigator>
  )
}

function RestaurantTabs() {
  return (
    <Tab.Navigator screenOptions={tabScreenOptions}>
      <Tab.Screen
        name="RestaurantBookings"
        component={RestaurantBookingsScreen}
        options={{
          tabBarLabel: 'Bookings',
          tabBarIcon: ({ focused }) => <BookingsIcon active={focused} />,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarLabel: 'Profile',
          tabBarIcon: ({ focused }) => <ProfileIcon active={focused} />,
        }}
      />
    </Tab.Navigator>
  )
}

// ── Main navigator ─────────────────────────────────────────────────────────────

export default function AppNavigator() {
  const [isLoggedIn, setIsLoggedIn] = useState(null)
  const [userRole, setUserRole]     = useState(null)

  useEffect(() => {
    const checkAuth = async () => {
      const token = await getToken()
      const user  = await getUser()
      setIsLoggedIn(!!token)
      setUserRole(user?.role || null)
    }
    checkAuth()
    const unsub = onAuthChange(checkAuth)
    return () => unsub()
  }, [])

  // ── Splash ──
  if (isLoggedIn === null) {
    return (
      <View style={sp.root}>
        {/* RESY badge */}
        <View style={sp.badge}>
          <Text style={sp.badgeText}>RESY</Text>
        </View>
        <Text style={sp.tagline}>Right this way</Text>
        <ActivityIndicator size="small" color={C.accent} style={{ marginTop: 48 }} />
      </View>
    )
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {isLoggedIn ? (
          <>
            <Stack.Screen
              name="Main"
              component={userRole === 'restaurant' ? RestaurantTabs : UserTabs}
            />
            <Stack.Screen
              name="RestaurantDetail"
              component={RestaurantDetailScreen}
              options={{
                headerShown: true,
                title: '',
                headerTintColor: C.textPrimary,
                headerStyle: { backgroundColor: C.bg },
                headerShadowVisible: false,
                headerBackTitleVisible: false,
              }}
            />
            <Stack.Screen
              name="Reservation"
              component={ReservationScreen}
              options={{
                headerShown: true,
                title: '',
                headerTintColor: C.textPrimary,
                headerStyle: { backgroundColor: C.bg },
                headerShadowVisible: false,
                headerBackTitleVisible: false,
              }}
            />
          </>
        ) : (
          <>
            <Stack.Screen name="Landing" component={LandingScreen} />
            <Stack.Screen name="Login"   component={LoginScreen}   />
            <Stack.Screen name="Signup"  component={SignupScreen}  />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  )
}

// ── Splash styles ──────────────────────────────────────────────────────────────

const sp = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: C.bg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badge: {
    backgroundColor: C.accent,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 4,
    marginBottom: 16,
  },
  badgeText: {
    color: C.white,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 2,
  },
  tagline: {
    color: C.accent,
    fontSize: 20,
    fontStyle: 'italic',
    fontWeight: '400',
  },
})