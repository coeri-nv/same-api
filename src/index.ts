import { openapi } from '@elysiajs/openapi'
import { Elysia } from 'elysia'

import { ROUTES } from '@/constants/routes'
import { db } from '@/database/client'
import { env } from '@/env'
import { calendarioRoutes } from '@/modules/calendario'
import { conviteRoutes } from '@/modules/convite'
import { cursoRoutes } from '@/modules/curso'
import { estagioRoutes } from '@/modules/estagio'
import { estudanteRoutes } from '@/modules/estudante'
import { frequenciaRoutes } from '@/modules/frequencia'
import { healthRoutes } from '@/modules/health'
import { importacaoEstagioRoutes } from '@/modules/importacao-estagio'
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
import { descreverModoEscuta, HOST_LOCAL, HOST_REDE, montarUrlsStartup } from '@/utils/network'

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
        // Sem "servers" no spec: o Scalar resolve os requests de teste contra a
        // origem da própria página (same-origin, sem CORS), então o "Try it"
        // funciona tanto por localhost quanto por IP/domínio. Antes, a URL fixa
        // http://localhost:PORT fazia o docs aberto por IP testar o localhost
        // do navegador ("Failed to fetch"). Consumidores externos do /docs/json
        // importam sem URL base — caso raro e dev-only (docs nem montam em
        // produção, ver docsHabilitado).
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
        '/estagios*': { max: 20, window: 60000 },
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
        '/estagios*': { max: 100, window: 60000 },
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
        '/estagios': { max: 20, window: 60000 },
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
        '/estagios*': { max: 20, window: 60000 },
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
  .use(estagioRoutes)
  .use(matriculaRoutes)
  .use(calendarioRoutes)
  .use(conviteRoutes)
  .use(manutencaoRoutes)
  .use(perfilRoutes)
  .use(usuarioRoutes)
  .use(importacaoFrequenciaRoutes)
  .use(importacaoMatriculaRoutes)
  .use(importacaoEstagioRoutes)
  .listen({
    // EXPOSE_NETWORK=true abre a API na rede; false escuta só em 127.0.0.1,
    // que atende tanto http://127.0.0.1:PORT quanto http://localhost:PORT
    hostname: env.EXPOSE_NETWORK ? HOST_REDE : HOST_LOCAL,
    port: env.PORT,
  })

// 0.0.0.0 não é navegável: exibimos o IP real da máquina na rede e também o
// atalho local, já que o bind curinga aceita os dois acessos
const { local: urlLocal, principal: baseUrl } = montarUrlsStartup(
  env.EXPOSE_NETWORK,
  app.server?.port ?? env.PORT,
)
// Verde quando só esta máquina responde; ciano quando a rede alcança a API
const linhaEscuta = env.EXPOSE_NETWORK
  ? `\x1b[36m🌍 Escuta:\x1b[0m  ${descreverModoEscuta(env.EXPOSE_NETWORK)}\n`
  : `\x1b[32m🔒 Escuta:\x1b[0m  ${descreverModoEscuta(env.EXPOSE_NETWORK)}\n`
const linhaUrls = urlLocal
  ? `\x1b[36m🌐 Rede:\x1b[0m   \x1b[4m${baseUrl}\x1b[0m\n` +
    `\x1b[32m🏠 Local:\x1b[0m  \x1b[4m${urlLocal}\x1b[0m\n`
  : `\x1b[36m🌐 URL:\x1b[0m    \x1b[4m${baseUrl}\x1b[0m\n`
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

// Com o banco fora o processo sobe, mas a API não funciona — o título não
// pode anunciar sucesso e contradizer o aviso vermelho do rodapé.
const titulo =
  dbStatus === 'Conectado'
    ? '\x1b[32m\x1b[1m🚀 Servidor iniciado com sucesso!\x1b[0m'
    : '\x1b[33m\x1b[1m⚠️  Servidor iniciado com avisos\x1b[0m'

console.log(`
${titulo}

${linhaUrls}${linhaEscuta}\x1b[35m📄 Docs:\x1b[0m   ${docsUrl}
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
