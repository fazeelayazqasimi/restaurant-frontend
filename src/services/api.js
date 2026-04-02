import axios from 'axios'
import AsyncStorage from '@react-native-async-storage/async-storage'

// DIRECT LIVE BACKEND — Local hata diya
const API_URL = 'https://restaurant-server-snowy.vercel.app/api'

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  },
  timeout: 30000  // 30 seconds timeout
})

// Add request interceptor for token
api.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem('token')
      if (token) {
        config.headers.Authorization = `Bearer ${token}`
      }
    } catch (error) {
      console.log('Token error:', error)
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Add response interceptor for debugging
api.interceptors.response.use(
  (response) => {
    return response
  },
  (error) => {
    console.log('API Error:', error.response?.status, error.response?.data)
    return Promise.reject(error)
  }
)

export default api