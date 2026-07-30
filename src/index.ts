import { openapi } from '@elysiajs/openapi'
import { Elysia } from 'elysia'

import { ROUTES } from '@/constants/routes'
import { db } from '@/database/client'
import { env } from '@/env'
import { calendarioRoutes } from '@/modules/calendario'
import { cursoRoutes } from '@/modules/curso'
import { estudanteRoutes } from '@/modules/estudante'
import { frequenciaRoutes } from '@/modules/frequencia'
import { healthRoutes } from '@/modules/health'
import { importacaoFrequenciaRoutes } from '@/modules/importacao-frequencia'
import { importacaoMatriculaRoutes } from '@/modules/importacao-matricula'
import { manutencaoRoutes } from '@/modules/manutencao'
import { matriculaRoutes } from '@/modules/matricula'
import { setupCors } from '@/plugins/cors'
import { createDbGuard } from '@/plugins/db-guard'
import { setupErrorHandler } from '@/plugins/error-handler'
import { createRateLimiter } from '@/plugins/rate-limiter'
import { ensureBunPackageManager } from '@/utils/check-package-manager'

ensureBunPackageManager()

const app = new Elysia({
  serve: {
    // idleTimeout: 0 desabilita o timeout de inatividade do Bun.
    // O padrão é 10s, o que fazia o servidor fechar a conexão durante
    // uploads longos ou processamento demorado de arquivos grandes.
    idleTimeout: 0,
    // Limite generoso: arquivo + 30MB de overhead para multipart/form-data
    maxRequestBodySize: (env.MAX_FILE_SIZE_MB + 30) * 1024 * 1024,
  },
})
  .use(
    openapi({
      documentation: {
        info: {
          description: 'SAME - Sistema de Acompanhamento e Monitoramento Estudantil',
          title: 'SAME API',
          version: '1.0.0',
        },
        servers: [
          {
            description: env.NODE_ENV === 'production' ? 'Production' : 'Development',
            url: `http://localhost:${env.PORT}`,
          },
        ],
      },
      path: ROUTES.docs,
    }),
  )
  .use(setupCors)
  .use(
    createRateLimiter({
      '*': { max: 100, window: 60000 },
      DELETE: {
        '/calendario*': { max: 20, window: 60000 },
        '/curso*': { max: 20, window: 60000 },
        '/estudante*': { max: 20, window: 60000 },
        '/manutencao*': { max: 5, window: 60000 },
        '/matricula*': { max: 20, window: 60000 },
      },
      GET: {
        '/calendario*': { max: 100, window: 60000 },
        '/curso*': { max: 100, window: 60000 },
        '/estudante*': { max: 100, window: 60000 },
        '/health': { max: 200, window: 60000 },
        '/matricula*': { max: 100, window: 60000 },
      },
      POST: {
        '/calendario': { max: 20, window: 60000 },
        '/curso': { max: 20, window: 60000 },
        '/estudante': { max: 20, window: 60000 },
        '/matricula': { max: 30, window: 60000 },
      },
      PUT: {
        '/calendario*': { max: 20, window: 60000 },
        '/curso*': { max: 20, window: 60000 },
        '/estudante*': { max: 20, window: 60000 },
        '/matricula*': { max: 20, window: 60000 },
      },
    }),
  )
  .use(setupErrorHandler)
  .use(createDbGuard())
  .use(healthRoutes)
  .use(estudanteRoutes)
  .use(frequenciaRoutes)
  .use(cursoRoutes)
  .use(matriculaRoutes)
  .use(calendarioRoutes)
  .use(manutencaoRoutes)
  .use(importacaoFrequenciaRoutes)
  .use(importacaoMatriculaRoutes)
  .listen({
    port: env.PORT,
  })

const host = app.server?.hostname
const port = app.server?.port
const baseUrl = `http://${host}:${port}`

let dbStatus = 'Desconectado'
try {
  const result = await db.execute('SELECT 1')
  if (result) {
    dbStatus = 'Conectado'
  }
} catch {
  dbStatus = 'Erro na conexão'
}

console.log(`
\x1b[32m\x1b[1m🚀 Servidor iniciado com sucesso!\x1b[0m

\x1b[36m🌐 URL:\x1b[0m    \x1b[4m${baseUrl}\x1b[0m
\x1b[35m📄 Docs:\x1b[0m   \x1b[4m${baseUrl}${ROUTES.docs}\x1b[0m
\x1b[34m🏥 Health:\x1b[0m \x1b[4m${baseUrl}${ROUTES.health}\x1b[0m
\x1b[33m🏦 Banco:\x1b[0m  ${dbStatus}
\x1b[35m📌 Ambiente:\x1b[0m ${env.NODE_ENV}
`)
