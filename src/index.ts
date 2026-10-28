import { openapi } from '@elysiajs/openapi'
import { Elysia } from 'elysia'

import { ROUTES } from '@/constants/routes'
import { db } from '@/database/client'
import { env } from '@/env'
import { calendarioRoutes } from '@/modules/calendario'
import { conviteRoutes } from '@/modules/convite'
import { cursoRoutes } from '@/modules/curso'
import { estudanteRoutes } from '@/modules/estudante'
import { frequenciaRoutes } from '@/modules/frequencia'
import { healthRoutes } from '@/modules/health'
import { importacaoFrequenciaRoutes } from '@/modules/importacao-frequencia'
import { importacaoMatriculaRoutes } from '@/modules/importacao-matricula'
import { manutencaoRoutes } from '@/modules/manutencao'
import { matriculaRoutes } from '@/modules/matricula'
import { perfilRoutes } from '@/modules/perfil'
import { usuarioRoutes } from '@/modules/usuario'
import { authPlugin } from '@/plugins/auth'
import { createAuthGuard } from '@/plugins/auth-guard'
import { setupCors } from '@/plugins/cors'
import { createDbGuard } from '@/plugins/db-guard'
import { setupErrorHandler } from '@/plugins/error-handler'
import { createRateLimiter } from '@/plugins/rate-limiter'
import { ensureBunPackageManager } from '@/utils/check-package-manager'

ensureBunPackageManager()

const docsHabilitado = env.NODE_ENV !== 'production'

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
      // A documentação é restrita a ambientes não-produção: em produção o
      // plugin não monta /docs (GET e /docs/json respondem 404), evitando
      // expor o mapa completo da API publicamente.
      enabled: docsHabilitado,
      path: ROUTES.docs,
    }),
  )
  .use(setupCors)
  .use(
    createRateLimiter({
      '*': { max: 100, window: 60000 },
      DELETE: {
        '/calendarios*': { max: 20, window: 60000 },
        '/convites*': { max: 10, window: 60000 },
        '/cursos*': { max: 20, window: 60000 },
        '/estudantes*': { max: 20, window: 60000 },
        '/frequencias*': { max: 20, window: 60000 },
        '/manutencao*': { max: 5, window: 60000 },
        '/matriculas*': { max: 20, window: 60000 },
        '/perfil': { max: 10, window: 60000 },
        '/usuarios*': { max: 10, window: 60000 },
      },
      GET: {
        '/calendarios*': { max: 100, window: 60000 },
        '/convites/pendente': { max: 30, window: 60000 },
        '/cursos*': { max: 100, window: 60000 },
        '/estudantes*': { max: 100, window: 60000 },
        '/frequencias*': { max: 100, window: 60000 },
        '/health': { max: 200, window: 60000 },
        '/matriculas*': { max: 100, window: 60000 },
        '/usuarios*': { max: 100, window: 60000 },
      },
      POST: {
        // Reforço do rate limit do login — teto GLOBAL de 10/min: hoje todas
        // as requisições chegam do IP do servidor Next (mesmo host em dev e
        // no PM2), então o bucket é compartilhado por todos os usuários.
        // Per-IP real só quando um reverse proxy (nginx) setar X-Real-IP na
        // frente (ver PROXIES_CONFIAVEIS em rate-limiter.ts e o repasse do
        // x-real-ip em same-web). Limite alto o bastante para não travar o
        // uso normal, baixo o bastante para conter força bruta.
        '/api/auth/sign-in/email': { max: 10, window: 60000 },
        '/calendarios': { max: 20, window: 60000 },
        '/convites': { max: 10, window: 60000 },
        // Aceite de convite (público) e reenvio (admin) — ambos sob /convites/*
        '/convites/*': { max: 5, window: 60000 },
        '/cursos': { max: 20, window: 60000 },
        '/estudantes': { max: 20, window: 60000 },
        '/frequencias': { max: 20, window: 60000 },
        '/matriculas': { max: 30, window: 60000 },
        '/perfil': { max: 20, window: 60000 },
        // Troca de senha — operação sensível, limite mais restritivo
        '/perfil/senha': { max: 5, window: 60000 },
        '/usuarios': { max: 10, window: 60000 },
      },
      PUT: {
        '/calendarios*': { max: 20, window: 60000 },
        '/cursos*': { max: 20, window: 60000 },
        '/estudantes*': { max: 20, window: 60000 },
        '/frequencias*': { max: 20, window: 60000 },
        '/matriculas*': { max: 20, window: 60000 },
        '/perfil': { max: 20, window: 60000 },
        '/usuarios*': { max: 20, window: 60000 },
      },
    }),
  )
  .use(setupErrorHandler)
  .use(createDbGuard())
  .use(authPlugin)
  .use(createAuthGuard(['admin'], { disableAuth: env.DISABLE_AUTH }))
  .use(healthRoutes)
  .use(estudanteRoutes)
  .use(frequenciaRoutes)
  .use(cursoRoutes)
  .use(matriculaRoutes)
  .use(calendarioRoutes)
  .use(conviteRoutes)
  .use(manutencaoRoutes)
  .use(perfilRoutes)
  .use(usuarioRoutes)
  .use(importacaoFrequenciaRoutes)
  .use(importacaoMatriculaRoutes)
  .listen({
    // 0.0.0.0 (padrão) expõe a API na rede; 127.0.0.1 a mantém só nesta máquina
    hostname: env.BIND_HOST,
    port: env.PORT,
  })

const host = app.server?.hostname
const port = app.server?.port
const baseUrl = `http://${host}:${port}`
const docsUrl = docsHabilitado
  ? `\x1b[4m${baseUrl}${ROUTES.docs}\x1b[0m`
  : '\x1b[90mdesabilitado em produção\x1b[0m'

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
\x1b[35m📄 Docs:\x1b[0m   ${docsUrl}
\x1b[34m🏥 Health:\x1b[0m \x1b[4m${baseUrl}${ROUTES.health}\x1b[0m
\x1b[33m🏦 Banco:\x1b[0m  ${dbStatus}
\x1b[35m📌 Ambiente:\x1b[0m ${env.NODE_ENV}
${
  env.DISABLE_AUTH
    ? '\x1b[31m\x1b[1m\n⚠️  AUTENTICAÇÃO DESABILITADA (DISABLE_AUTH=true) — todas as rotas passam sem sessão\x1b[0m\n'
    : ''
}${
  dbStatus !== 'Conectado'
    ? '\x1b[31m\x1b[1m\n⚠️  BANCO DE DADOS INDISPONÍVEL — o servidor está rodando, mas a API não funcionará até que o banco volte\x1b[0m\n'
    : ''
}
`)
