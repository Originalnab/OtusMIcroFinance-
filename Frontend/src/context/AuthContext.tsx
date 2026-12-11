import React, { createContext, useContext, useState, useEffect } from 'react'
import { User, Role } from '../types'
import { clearSession, fetchAuthConfig, readSession, signIn, type Session } from '../services/session'
import { DEMO_USERS } from '../data/mockData'

interface AuthContextType {
  currentUser: User | null
  currentRole: Role | null
  isAuthenticated: boolean
  authLoading: boolean
  demoEnabled: boolean
  loginAs: (role: Role) => void
  login: (identifier: string, password: string) => Promise<Role>
  logout: () => void
}

function sessionUser(session: Session): User {
  return {
    id: session.user.id,
    identifier: session.user.identifier,
    fullName: session.user.full_name,
    role: session.user.role,
    branch: session.user.branch,
    lastLoginAt: new Date().toISOString(),
  }
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const session = readSession()
    return session ? sessionUser(session) : null
  })
  const [authLoading, setAuthLoading] = useState(true)
  const [demoEnabled, setDemoEnabled] = useState(false)

  useEffect(() => {
    let active = true
    fetchAuthConfig().then(({ demo_enabled }) => {
      if (!active) return
      setDemoEnabled(demo_enabled)
      if (demo_enabled && !readSession()) {
        const role = localStorage.getItem('otus_active_role') || 'customer'
        setCurrentUser((user) => user ?? DEMO_USERS[role] ?? DEMO_USERS.customer)
      }
    }).catch(() => {
      // The signed-in API still validates the session when configuration is unavailable.
    }).finally(() => { if (active) setAuthLoading(false) })
    return () => { active = false }
  }, [])

  const currentRole = currentUser?.role || null
  const isAuthenticated = !!currentUser

  const loginAs = (role: Role) => {
    if (!demoEnabled || readSession()) return
    const user = DEMO_USERS[role]
    if (user) {
      setCurrentUser(user)
      localStorage.setItem('otus_active_role', role)
    }
  }

  const login = async (identifier: string, password: string) => {
    const session = await signIn(identifier, password)
    setCurrentUser(sessionUser(session))
    return session.user.role
  }

  const logout = () => {
    clearSession()
    setCurrentUser(null)
    localStorage.removeItem('otus_active_role')
  }

  useEffect(() => {
    if (currentUser?.role) {
      localStorage.setItem('otus_active_role', currentUser.role)
    }
  }, [currentUser])

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        currentRole,
        isAuthenticated,
        authLoading,
        demoEnabled,
        loginAs,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
