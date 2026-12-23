import { Navigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getCurrentUserApi } from '../services/authService'
import { useAuthStore } from '../store/authStore'

export default function ProtectedRoute({ children, allowedRoles, requireValidation = false }) {
  const token = useAuthStore((s) => s.token)
  const user = useAuthStore((s) => s.user)
  const { isFetching, isError, refetch } = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: getCurrentUserApi,
    enabled: requireValidation && Boolean(token),
    retry: false,
    staleTime: 0,
    refetchOnMount: 'always',
  })

  if (!token || !user) return <Navigate to="/login" replace />
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />
  }

  if (requireValidation && isFetching) return null

  if (requireValidation && isError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 text-center">
        <div>
          <p className="text-sm text-slate-600">Unable to verify your login. Please try again.</p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-3 text-sm font-semibold text-[#6c5ce7]"
          >
            Try again
          </button>
        </div>
      </div>
    )
  }

  return children
}

