const rawApiBase = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '')

/**
 * Base URL for all backend API requests.
 * - Set VITE_API_BASE_URL in Cloudflare Pages (e.g. https://api.otusmicrofinance.com/api/v1).
 * - When unset (local dev, vite preview, or single-origin Cloudflare Tunnel), defaults to '/api/v1'.
 */
export const API_BASE = rawApiBase
  ? rawApiBase.endsWith('/api/v1')
    ? rawApiBase
    : `${rawApiBase}/api/v1`
  : '/api/v1'
