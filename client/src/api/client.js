import axios from 'axios'

export const TOKEN_KEY = 'shop_token'

const baseURL = (import.meta.env.VITE_API_URL || 'http://localhost:5050').replace(/\/$/, '') + '/api'

const api = axios.create({ baseURL })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export function errorMessage(err) {
  return err?.response?.data?.message || err?.message || 'Something went wrong'
}

export default api
