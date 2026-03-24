import AsyncStorage from '@react-native-async-storage/async-storage'

const listeners = []

export const onAuthChange = (fn) => {
  listeners.push(fn)
  return () => {
    const i = listeners.indexOf(fn)
    if (i > -1) listeners.splice(i, 1)
  }
}

const notifyAll = () => listeners.forEach(fn => fn())

export const saveAuth = async (token, user) => {
  await AsyncStorage.setItem('token', token)
  await AsyncStorage.setItem('user', JSON.stringify(user))
  notifyAll()
}

export const getToken = async () => {
  return await AsyncStorage.getItem('token')
}

export const getUser = async () => {
  const user = await AsyncStorage.getItem('user')
  return user ? JSON.parse(user) : null
}

export const removeAuth = async () => {
  await AsyncStorage.removeItem('token')
  await AsyncStorage.removeItem('user')
  notifyAll()
}