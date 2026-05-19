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
  try {
    // Pehle dono save karo SAATH MEIN — phir notify karo
    await AsyncStorage.multiSet([
      ['token', token],
      ['user', JSON.stringify(user)]
    ])
    notifyAll()  // ✅ Ab dono save ho chuke hain
  } catch (e) {
    console.log('saveAuth error:', e)
    throw e
  }
}

export const getToken = async () => {
  try {
    return await AsyncStorage.getItem('token')
  } catch (e) {
    return null
  }
}

export const getUser = async () => {
  try {
    const user = await AsyncStorage.getItem('user')
    return user ? JSON.parse(user) : null
  } catch (e) {
    return null
  }
}

export const removeAuth = async () => {
  try {
    await AsyncStorage.multiRemove(['token', 'user'])
    notifyAll()
  } catch (e) {
    console.log('removeAuth error:', e)
  }
}