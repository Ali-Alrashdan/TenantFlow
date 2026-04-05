'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AuthUserDTO, TenantMembershipDTO } from '@shared/types'
import { apiClient, authApi } from '@/lib/api'
import { wsClient } from '@/lib/websocket'

interface AuthState {
  user: AuthUserDTO | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null

  login: (email: string, password: string) => Promise<void>
  register: (
    email: string,
    password: string,
    firstName: string,
    lastName: string
  ) => Promise<void>
  logout: () => Promise<void>
  loadUser: () => Promise<void>
  clearError: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: true,
      error: null,

      login: async (email: string, password: string) => {
        set({ isLoading: true, error: null })
        try {
          const response = await authApi.login({ email, password })
          apiClient.setToken(response.accessToken)
          wsClient.connect(response.accessToken)
          set({
            user: response.user,
            isAuthenticated: true,
            isLoading: false,
          })
        } catch (err: any) {
          set({
            error: err.message || 'Login failed',
            isLoading: false,
          })
          throw err
        }
      },

      register: async (
        email: string,
        password: string,
        firstName: string,
        lastName: string
      ) => {
        set({ isLoading: true, error: null })
        try {
          const response = await authApi.register({
            email,
            password,
            firstName,
            lastName,
          })
          apiClient.setToken(response.accessToken)
          wsClient.connect(response.accessToken)
          set({
            user: response.user,
            isAuthenticated: true,
            isLoading: false,
          })
        } catch (err: any) {
          set({
            error: err.message || 'Registration failed',
            isLoading: false,
          })
          throw err
        }
      },

      logout: async () => {
        try {
          await authApi.logout()
        } catch {
          // Ignore logout errors
        } finally {
          wsClient.disconnect()
          apiClient.clearToken()
          set({
            user: null,
            isAuthenticated: false,
            isLoading: false,
            error: null,
          })
        }
      },

      loadUser: async () => {
        apiClient.loadToken()
        const token = apiClient.getToken()

        if (!token) {
          set({ isLoading: false, isAuthenticated: false })
          return
        }

        try {
          const user = await authApi.me()
          wsClient.connect(token)
          set({
            user,
            isAuthenticated: true,
            isLoading: false,
          })
        } catch {
          apiClient.clearToken()
          set({
            user: null,
            isAuthenticated: false,
            isLoading: false,
          })
        }
      },

      clearError: () => set({ error: null }),
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
)

export function useUser(): AuthUserDTO | null {
  return useAuthStore((state) => state.user)
}

export function useIsAuthenticated(): boolean {
  return useAuthStore((state) => state.isAuthenticated)
}

export function useMemberships(): TenantMembershipDTO[] {
  return useAuthStore((state) => state.user?.memberships || [])
}
