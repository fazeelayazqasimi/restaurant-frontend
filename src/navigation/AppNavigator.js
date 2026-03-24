import React, { useState, useEffect } from 'react'
import { NavigationContainer } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { Text, ActivityIndicator, View, StyleSheet, Platform } from 'react-native'

import LandingScreen from '../screens/Landing/LandingScreen'
import LoginScreen from '../screens/Auth/LoginScreen'
import SignupScreen from '../screens/Auth/SignupScreen'
import HomeScreen from '../screens/Home/HomeScreen'
import RestaurantDetailScreen from '../screens/Restaurant/RestaurantDetailScreen'
import RestaurantBookingsScreen from '../screens/Restaurant/RestaurantBookingsScreen'
import ReservationScreen from '../screens/Reservation/ReservationScreen'
import MyBookingsScreen from '../screens/Reservation/MyBookingsScreen'
import ProfileScreen from '../screens/Profile/ProfileScreen'

import { getToken, getUser, onAuthChange } from '../store/authStore'

const Stack = createNativeStackNavigator()
const Tab   = createBottomTabNavigator()

function TabIcon({ glyph, color }) {
  const active = color === '#f43f5e'
  return (
    <View style={[
      tabIconS.wrap,
      active ? tabIconS.active : tabIconS.inactive,
    ]}>
      <Text style={{ fontSize: 17, color, lineHeight: 22 }}>{glyph}</Text>
    </View>
  )
}

const tabIconS = StyleSheet.create({
  wrap: {
    width: 38, height: 28, borderRadius: 8,
    justifyContent: 'center', alignItems: 'center', borderWidth: 1,
  },
  active:   { backgroundColor: '#fef2f4', borderColor: '#fde8ec' },
  inactive: { backgroundColor: 'transparent', borderColor: 'transparent' },
})

const tabOptions = {
  headerShown: false,
  tabBarActiveTintColor:   '#f43f5e',
  tabBarInactiveTintColor: '#b0bec5',
  tabBarStyle: {
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#f0f2f5',
    height: Platform.OS === 'ios' ? 80 : 62,
    shadowColor: '#64748b',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 12,
  },
  tabBarLabelStyle: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.1,
    marginTop: 2,
  },
}

function UserTabs() {
  return (
    <Tab.Navigator screenOptions={tabOptions}>
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarLabel: 'Explore',
          tabBarIcon: ({ color }) => <TabIcon glyph="⌂" color={color} />,
        }}
      />
      <Tab.Screen
        name="MyBookings"
        component={MyBookingsScreen}
        options={{
          tabBarLabel: 'Bookings',
          tabBarIcon: ({ color }) => <TabIcon glyph="▤" color={color} />,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarLabel: 'Profile',
          tabBarIcon: ({ color }) => <TabIcon glyph="◉" color={color} />,
        }}
      />
    </Tab.Navigator>
  )
}

function RestaurantTabs() {
  return (
    <Tab.Navigator screenOptions={tabOptions}>
      <Tab.Screen
        name="RestaurantBookings"
        component={RestaurantBookingsScreen}
        options={{
          tabBarLabel: 'Bookings',
          tabBarIcon: ({ color }) => <TabIcon glyph="▤" color={color} />,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarLabel: 'Profile',
          tabBarIcon: ({ color }) => <TabIcon glyph="◉" color={color} />,
        }}
      />
    </Tab.Navigator>
  )
}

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

  if (isLoggedIn === null) {
    return (
      <View style={splash.root}>
        <View style={splash.mark}>
          <Text style={splash.markText}>T</Text>
        </View>
        <Text style={splash.brand}>TableBook</Text>
        <Text style={splash.tagline}>Reserve your seat, every time.</Text>
        <ActivityIndicator size="small" color="#f43f5e" style={{ marginTop: 40 }} />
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
                title: 'Restaurant',
                headerTintColor: '#f43f5e',
                headerStyle: { backgroundColor: '#ffffff' },
                headerTitleStyle: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
                headerShadowVisible: false,
                headerBackTitleVisible: false,
              }}
            />
            <Stack.Screen
              name="Reservation"
              component={ReservationScreen}
              options={{
                headerShown: true,
                title: 'Reserve Table',
                headerTintColor: '#f43f5e',
                headerStyle: { backgroundColor: '#ffffff' },
                headerTitleStyle: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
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

const splash = StyleSheet.create({
  root: {
    flex: 1, backgroundColor: '#f5f4f0',
    justifyContent: 'center', alignItems: 'center',
  },
  mark: {
    width: 60, height: 60, backgroundColor: '#f43f5e',
    borderRadius: 18, justifyContent: 'center', alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#f43f5e',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3, shadowRadius: 16, elevation: 10,
  },
  markText: { color: '#fff', fontSize: 28, fontWeight: '800' },
  brand:    { fontSize: 22, fontWeight: '800', color: '#0f172a', letterSpacing: -0.3, marginBottom: 6 },
  tagline:  { fontSize: 13, color: '#94a3b8', letterSpacing: 0.2 },
})