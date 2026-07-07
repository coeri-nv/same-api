import type { Elysia } from 'elysia'

import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

export interface RateLimitConfig {
  max: number
  window: number
}

export interface RateLimiterRules {
  '*'?: RateLimitConfig
  DELETE?: Record<string, RateLimitConfig>
  GET?: Record<string, RateLimitConfig>
  PATCH?: Record<string, RateLimitConfig>
  POST?: Record<string, RateLimitConfig>
  PUT?: Record<string, RateLimitConfig>
}

type HttpMethod = 'DELETE' | 'GET' | 'HEAD' | 'OPTIONS' | 'PATCH' | 'POST' | 'PUT'

interface StoreEntry {
  count: number
  reset: number
}

const matchPath = (pathname: string, pattern: string): boolean => {
  if (pattern === pathname) return true
  if (pattern.endsWith('*')) {
    const prefix = pattern.slice(0, -1)
    return pathname.startsWith(prefix)
  }
  return false
}

export const createRateLimiter = (rules: RateLimiterRules) => {
  return (app: Elysia) => {
    const store = new Map<string, StoreEntry>()

    const cleanup = () => {
      const now = Date.now()
      for (const [key, entry] of store.entries()) {
        if (now > entry.reset) {
          store.delete(key)
        }
      }
    }

    setInterval(cleanup, 60000)

    const getRule = (method: HttpMethod, pathname: string): RateLimitConfig | undefined => {
      const methodConfig = rules[method as keyof RateLimiterRules] as
        | Record<string, RateLimitConfig>
        | undefined

      if (methodConfig) {
        for (const [pattern, config] of Object.entries(methodConfig)) {
          if (config && matchPath(pathname, pattern)) {
            return config
          }
        }
      }

      return rules['*']
    }

    return app.onRequest(({ request }) => {
      const ip = request.headers.get('x-forwarded-for') ?? 'unknown'

      const method = request.method.toUpperCase() as HttpMethod
      const pathname = new URL(request.url).pathname

      const rule = getRule(method, pathname)

      if (!rule || !rule.max || !rule.window) {
        return undefined
      }

      const storeKey = `${ip}:${method}:${pathname}`
      const now = Date.now()
      let entry = store.get(storeKey)

      if (!entry || now > entry.reset) {
        entry = { count: 1, reset: now + rule.window }
        store.set(storeKey, entry)
        return undefined
      }

      entry.count += 1
      if (entry.count > rule.max) {
        const retryAfter = Math.ceil((entry.reset - now) / 1000)

        throw new AppError(
          ErrorCode.RATE_LIMIT_EXCEEDED,
          'Limite de requisições excedido. Tente novamente em alguns momentos.',
          HttpStatusCode.TOO_MANY_REQUESTS,
          {
            retryAfter,
            window: rule.window,
          },
        )
      }

      return undefined
    })
  }
}
