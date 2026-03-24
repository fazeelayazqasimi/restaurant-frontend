import React, { useState, useEffect } from 'react'
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator, RefreshControl,
  TextInput, StatusBar, Platform
} from 'react-native'
import api from '../../services/api'

export default function HomeScreen({ navigation }) {
  const [restaurants, setRestaurants] = useState([])
  const [filtered, setFiltered]       = useState([])
  const [loading, setLoading]         = useState(true)
  const [refreshing, setRefreshing]   = useState(false)
  const [search, setSearch]           = useState('')
  const [focused, setFocused]         = useState(false)

  const fetchRestaurants = async () => {
    try {
      const res = await api.get('/restaurants')
      setRestaurants(res.data.restaurants)
      setFiltered(res.data.restaurants)
    } catch (error) {
      console.error('Fetch restaurants error:', error)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => { fetchRestaurants() }, [])

  useEffect(() => {
    if (search === '') {
      setFiltered(restaurants)
    } else {
      setFiltered(restaurants.filter(r =>
        r.name.toLowerCase().includes(search.toLowerCase()) ||
        r.location.toLowerCase().includes(search.toLowerCase())
      ))
    }
  }, [search])

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.93}
      onPress={() => navigation.navigate('RestaurantDetail', { restaurant: item })}
    >
      {/* Image area */}
      <View style={styles.cardImage}>
        <View style={styles.cardImageInner}>
          <Text style={styles.cardImageIcon}>⑉</Text>
        </View>
        <View style={styles.hoursPill}>
          <Text style={styles.hoursPillText}>{item.openingTime} — {item.closingTime}</Text>
        </View>
      </View>

      {/* Body */}
      <View style={styles.cardBody}>
        <Text style={styles.cardTitle} numberOfLines={1}>{item.name}</Text>
        <View style={styles.cardMetaRow}>
          <Text style={styles.cardMetaDot}>◎</Text>
          <Text style={styles.cardLocation} numberOfLines={1}>{item.location}</Text>
        </View>
        {item.description ? (
          <Text style={styles.cardDesc} numberOfLines={2}>{item.description}</Text>
        ) : null}
        <TouchableOpacity
          style={styles.bookBtn}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('Reservation', { restaurant: item })}
        >
          <Text style={styles.bookBtnText}>Reserve Table</Text>
          <Text style={styles.bookBtnArrow}>→</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  )

  if (loading) {
    return (
      <View style={styles.loadingScreen}>
        <StatusBar barStyle="dark-content" backgroundColor="#f5f4f0" />
        <ActivityIndicator size="large" color="#f43f5e" />
        <Text style={styles.loadingText}>Loading restaurants</Text>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#f43f5e" />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerBrandRow}>
          <View style={styles.headerMark}>
            <Text style={styles.headerMarkIcon}>⑉</Text>
          </View>
          <Text style={styles.headerBrand}>TableBook</Text>
        </View>
        <Text style={styles.headerHeading}>Find your{'\n'}next table.</Text>
        <Text style={styles.headerSub}>
          {restaurants.length} restaurant{restaurants.length !== 1 ? 's' : ''} available
        </Text>
      </View>

      {/* Search */}
      <View style={styles.searchWrap}>
        <View style={[styles.searchBox, focused && styles.searchBoxFocused]}>
          <Text style={[styles.searchIcon, focused && styles.searchIconFocused]}>⌕</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search by name or location"
            placeholderTextColor="#b0b8c8"
            value={search}
            onChangeText={setSearch}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            selectionColor="#f43f5e"
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Text style={styles.searchClear}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
        {search.length > 0 && (
          <Text style={styles.searchCount}>
            {filtered.length} result{filtered.length !== 1 ? 's' : ''}
          </Text>
        )}
      </View>

      {/* List */}
      {filtered.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>⌕</Text>
          <Text style={styles.emptyTitle}>No results found</Text>
          <Text style={styles.emptySubtitle}>Try a different name or location</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => item.id.toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); fetchRestaurants() }}
              tintColor="#f43f5e"
              colors={['#f43f5e']}
            />
          }
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f4f0',
  },

  // Loading
  loadingScreen: {
    flex: 1,
    backgroundColor: '#f5f4f0',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 14,
  },
  loadingText: {
    color: '#94a3b8',
    fontSize: 13,
    letterSpacing: 0.4,
    marginTop: 4,
  },

  // Header
  header: {
    backgroundColor: '#f43f5e',
    paddingTop: Platform.OS === 'ios' ? 58 : 40,
    paddingBottom: 30,
    paddingHorizontal: 24,
  },
  headerBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 20,
  },
  headerMark: {
    width: 30,
    height: 30,
    backgroundColor: 'rgba(0,0,0,0.15)',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerMarkIcon: {
    fontSize: 15,
    color: '#fff',
  },
  headerBrand: {
    fontSize: 13,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.9)',
    letterSpacing: 0.3,
  },
  headerHeading: {
    fontSize: 34,
    fontWeight: '800',
    color: '#fff',
    lineHeight: 42,
    letterSpacing: -0.6,
    marginBottom: 8,
  },
  headerSub: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.65)',
    letterSpacing: 0.2,
  },

  // Search
  searchWrap: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eef0f4',
    gap: 8,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f4f0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderWidth: 1.5,
    borderColor: 'transparent',
    gap: 10,
  },
  searchBoxFocused: {
    borderColor: '#f43f5e',
    backgroundColor: '#fff',
  },
  searchIcon: {
    fontSize: 16,
    color: '#b0b8c8',
    lineHeight: 20,
  },
  searchIconFocused: {
    color: '#f43f5e',
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#1e293b',
    padding: 0,
  },
  searchClear: {
    fontSize: 12,
    color: '#94a3b8',
    lineHeight: 18,
  },
  searchCount: {
    fontSize: 12,
    color: '#94a3b8',
    paddingHorizontal: 2,
  },

  // List
  list: {
    padding: 16,
    paddingBottom: 40,
  },

  // Card
  card: {
    backgroundColor: '#fff',
    borderRadius: 18,
    marginBottom: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#eef0f4',
    shadowColor: '#64748b',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
  },
  cardImage: {
    height: 128,
    backgroundColor: '#fef2f4',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  cardImageInner: {
    width: 58,
    height: 58,
    borderRadius: 16,
    backgroundColor: 'rgba(244,63,94,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(244,63,94,0.14)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardImageIcon: {
    fontSize: 26,
    color: '#f43f5e',
  },
  hoursPill: {
    position: 'absolute',
    bottom: 10,
    right: 12,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: 99,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: '#eef0f4',
  },
  hoursPillText: {
    fontSize: 11,
    color: '#64748b',
    letterSpacing: 0.2,
    fontWeight: '500',
  },
  cardBody: {
    padding: 16,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0f172a',
    letterSpacing: -0.2,
    marginBottom: 6,
  },
  cardMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 4,
  },
  cardMetaDot: {
    fontSize: 11,
    color: '#94a3b8',
    lineHeight: 16,
  },
  cardLocation: {
    fontSize: 13,
    color: '#64748b',
    flex: 1,
  },
  cardDesc: {
    fontSize: 13,
    color: '#94a3b8',
    lineHeight: 19,
    marginBottom: 14,
  },
  bookBtn: {
    backgroundColor: '#f43f5e',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  bookBtnText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 13,
    letterSpacing: 0.2,
  },
  bookBtnArrow: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
    lineHeight: 18,
  },

  // Empty
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    paddingBottom: 60,
  },
  emptyIcon: {
    fontSize: 32,
    color: '#cbd5e1',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#64748b',
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#94a3b8',
  },
})