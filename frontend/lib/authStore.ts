import { create } from 'zustand'

interface AuthState {
    token: string | null
    userId: string | null
    role: string | null
    name: string | null
    login: (token: string, userId: string, role: string, name?: string) => void
    logout: () => void
    initialize: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
    token: typeof window !== 'undefined' ? localStorage.getItem('token') : null,
    userId: typeof window !== 'undefined' ? localStorage.getItem('userId') : null,
    role: typeof window !== 'undefined' ? localStorage.getItem('role') : null,
    name: typeof window !== 'undefined' ? localStorage.getItem('name') : null,
    login: (token, userId, role, name = "User") => {
        localStorage.setItem('token', token)
        localStorage.setItem('userId', userId)
        localStorage.setItem('role', role)
        localStorage.setItem('name', name)
        set({ token, userId, role, name })
    },
    logout: () => {
        localStorage.removeItem('token')
        localStorage.removeItem('userId')
        localStorage.removeItem('role')
        localStorage.removeItem('name')
        set({ token: null, userId: null, role: null, name: null })
    },
    initialize: () => {
        // Already initialized in defaults
    }
}))
