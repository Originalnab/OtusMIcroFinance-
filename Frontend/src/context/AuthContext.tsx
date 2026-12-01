import React, { createContext, useContext, useState, useEffect } from 'react'
import { User, Role } from '../types'
import { DEMO_USERS } from '../data/mockData'

interface AuthContextType {
  currentUser: User | null
  currentRole: Role | null
  isAuthenticated: boolean
  loginAs: (role: Role) => void
  logout: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const savedRole = localStorage.getItem('otus_active_role') as Role | null
    if (savedRole && DEMO_USERS[savedRole]) {
      return DEMO_USERS[savedRole]
    }
    // Default to Customer for instant initial showcase
    return DEMO_USERS['customer']
  })

  const currentRole = currentUser?.role || null
  const isAuthenticated = !!currentUser

  const loginAs = (role: Role) => {
    const user = DEMO_USERS[role]
    if (user) {
      setCurrentUser(user)
      localStorage.setItem('otus_active_role', role)
    }
  }

  const logout = () => {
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
        loginAs,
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
