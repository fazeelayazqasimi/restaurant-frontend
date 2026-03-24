import axios from 'axios'
import AsyncStorage from '@react-native-async-storage/async-storage'

const API_URL = __DEV__ 
  ? 'http://192.168.100.19:5000/api'          // Local
  : 'https://restaurant-server-phi-two.vercel.app/api'  // Live

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
})

api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

export default api