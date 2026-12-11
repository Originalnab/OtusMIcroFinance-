import { API_BASE } from '../config/api'
import type { Role } from '../types'

export interface Session {
  access_token: string
  user: {
    id: string
    identifier: string
    full_name: string
    role: Role
    branch: string
    customer_id: string | null
  }
}

const SESSION_KEY = 'otus_session'
let demoSession: { role: string; result: Promise<Session> } | undefined

export function readSession(): Session | null {
  try {
    return JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null')
  } catch {
    return null
  }
}

export function clearSession() {
  sessionStorage.removeItem(SESSION_KEY)
  demoSession = undefined
}

async function requestSession(identifier: string, password: string, role?: string): Promise<Session> {
  const response = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier, password, role }),
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(typeof error.detail === 'string' ? error.detail : 'Could not sign in')
  }
  return response.json()
}

export async function signIn(identifier: string, password: string) {
  const session = await requestSession(identifier, password)
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session))
  return session
}

export async function getSession(): Promise<Session> {
  const saved = readSession()
  if (saved) return saved
  const role = localStorage.getItem('otus_active_role') || 'customer'
  if (!demoSession || demoSession.role !== role) {
    const result = requestSession('', 'demo-pass', role)
    demoSession = { role, result }
    result.catch(() => {
      if (demoSession?.result === result) demoSession = undefined
    })
  }
  return demoSession.result
}

export async function authFetch(input: string, init?: RequestInit) {
  const saved = readSession()
  const pending = getSession()
  const usedDemo = saved ? undefined : demoSession

  const send = (session: Session) => {
    const headers = new Headers(init?.headers)
    headers.set('Authorization', `Bearer ${session.access_token}`)
    return fetch(input, { ...init, headers })
  }

  const response = await send(await pending)
  if (response.status !== 401) return response
  if (init?.signal?.aborted) throw new DOMException('The request was aborted', 'AbortError')

  if (saved) {
    if (readSession()?.access_token === saved.access_token) sessionStorage.removeItem(SESSION_KEY)
    throw new Error('Your session expired. Sign in again to continue.')
  }

  const currentRole = localStorage.getItem('otus_active_role') || 'customer'
  if (!usedDemo || readSession() || currentRole !== usedDemo.role) return response
  // Concurrent requests using the old token share the same replacement session.
  if (demoSession === usedDemo) demoSession = undefined
  const refreshed = await send(await getSession())
  if (refreshed.status === 401) throw new Error('Your demo session could not be renewed. Sign in again to continue.')
  return refreshed
}

export async function fetchAuthConfig() {
  const response = await fetch(`${API_BASE}/auth/config`)
  if (!response.ok) throw new Error('Could not load sign-in configuration')
  return response.json() as Promise<{ demo_enabled: boolean }>
}
