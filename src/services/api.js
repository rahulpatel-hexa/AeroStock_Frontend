import axios from 'axios'
import { useAuthStore } from '../store/authStore'
import { queryClient } from '../lib/queryClient'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

const INACTIVE_ACCOUNT_MESSAGES = {
  COMPANY_INACTIVE: 'Your company account is inactive. Please contact the administrator.',
  USER_INACTIVE: 'Your account is inactive. Please contact your company admin.',
}

// REQUEST: har request me token lagao
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// RESPONSE: error ko ek standard format me badlo + 401 handle karo
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const inactiveMessage =
      INACTIVE_ACCOUNT_MESSAGES[error.response?.data?.code]

    if (inactiveMessage) {
      useAuthStore.getState().logout()
      queryClient.clear()
      window.sessionStorage.setItem(
        'inactive-account-notice',
        inactiveMessage
      )

      if (window.location.pathname !== '/login') {
        window.location.replace('/login')
      } else {
        window.dispatchEvent(new CustomEvent('account-inactive', {
          detail: inactiveMessage,
        }))
      }
    }

    if (error.response?.status === 401) {
      useAuthStore.getState().logout()
    }

    const message =
      error.response?.data?.message || error.message || 'Something went wrong'
    const apiError = new Error(message)
    apiError.status = error.response?.status
    apiError.response = error.response
    apiError.code = error.response?.data?.code

    return Promise.reject(apiError)
  }
)

export default api