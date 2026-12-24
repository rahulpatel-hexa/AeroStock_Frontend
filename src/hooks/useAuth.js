import { useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  getCurrentUserApi,
  loginApi,
  updateMeApi,
  changePasswordApi,
} from '../services/authService'
import { useAuthStore } from '../store/authStore'

export const useLogin = () => {
  const setAuth = useAuthStore((s) => s.setAuth)
  const navigate = useNavigate()

  return useMutation({
    mutationFn: loginApi,
    onSuccess: ({ token, user }) => {
      setAuth({ user, token })
      window.sessionStorage.removeItem('inactive-account-notice')
      toast.success('Login successful')
      navigate('/dashboard', { replace: true })
    },
    onError: (error) => {
      if (error.code === 'COMPANY_INACTIVE' || error.code === 'USER_INACTIVE') return
      toast.error(error.message) // api.js ne already clean message bana diya hai
    },
  })
}

export const useUpdateProfile = () => {
  const setAuth = useAuthStore((s) => s.setAuth)

  return useMutation({
    mutationFn: async (payload) => {
      await updateMeApi(payload)
      return getCurrentUserApi()
    },
    onSuccess: (user) => {
      const currentUser = useAuthStore.getState().user
      setAuth({
        user: { ...user, company: user.company ?? currentUser?.company ?? null },
        token: useAuthStore.getState().token,
      })
      toast.success('Profile updated successfully')
    },
    onError: (error) => {
      toast.error(error.message)
    },
  })
}

export const useChangePassword = () => {
  return useMutation({
    mutationFn: changePasswordApi,
    onSuccess: () => {
      toast.success('Password updated successfully')
    },
    onError: (error) => {
      console.log('error', error)
      toast.error(error.message)
    },
  })
}