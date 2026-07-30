import { defineStore } from 'pinia'
import { ref } from 'vue'
import { USER_ACCOUNTS } from '@/mock/users'
import type { AuthUser } from '@/types/auth'

const AUTH_KEY = 'robot-os-auth'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<AuthUser | null>(loadUser())

  function loadUser(): AuthUser | null {
    const raw = localStorage.getItem(AUTH_KEY)
    if (!raw) return null
    try {
      return JSON.parse(raw) as AuthUser
    } catch {
      return null
    }
  }

  function login(username: string, password: string): boolean {
    const account = USER_ACCOUNTS.find(
      (item) => item.username === username && item.password === password,
    )
    if (!account) return false

    user.value = {
      username: account.username,
      role: account.role,
      displayName: account.displayName,
    }
    localStorage.setItem(AUTH_KEY, JSON.stringify(user.value))
    return true
  }

  function logout() {
    user.value = null
    localStorage.removeItem(AUTH_KEY)
  }

  return { user, login, logout }
})
