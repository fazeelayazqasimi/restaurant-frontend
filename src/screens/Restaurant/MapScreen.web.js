import { View, Text, StyleSheet } from 'react-native'

export default function MapScreen() {
  return (
    <View style={s.root}>
      <Text style={s.text}>Map is not supported on web</Text>
    </View>
  )
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    fontSize: 15,
    color: '#666666',
    fontWeight: '600',
  },
})