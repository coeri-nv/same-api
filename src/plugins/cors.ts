import type { Elysia } from 'elysia'

/**
 * Configuração CORS para permitir que o frontend (Next.js em localhost:3000)
 * envie requisições diretamente para a API (porta 3001), sem passar pelo
 * Next.js — contornando o limite de body de 1MB/10MB do Next.js.
 *
 * Uso no frontend:
 *   fetch('http://localhost:3001/importacoes/matriculas', {
 *     method: 'POST',
 *     body: formData,
 *   })
 */
export function setupCors(app: Elysia) {
  return app.onRequest(({ request, set }) => {
    const origin = request.headers.get('origin') ?? ''

    // Origens permitidas
    const origensPermitidas = [
      'http://localhost:3000',
      'http://localhost:3001',
      'http://127.0.0.1:3000',
      'http://127.0.0.1:3001',
    ]

    if (origensPermitidas.includes(origin)) {
      set.headers['Access-Control-Allow-Origin'] = origin
      set.headers['Vary'] = 'Origin'
    }

    set.headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, PATCH, OPTIONS'
    set.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization, X-Requested-With'
    set.headers['Access-Control-Max-Age'] = '86400'

    // Responder imediatamente a preflight OPTIONS
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204 })
    }

    return undefined
  })
}
