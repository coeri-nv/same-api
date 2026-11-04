import { z } from 'zod'

const schemaDescriptions: Record<string, string> = {
  BETTER_AUTH_SECRET: 'Segredo usado pelo Better Auth para assinar sessões e tokens',
  BETTER_AUTH_TRUSTED_ORIGINS:
    'Origens confiáveis (CSRF) separadas por vírgula, ex.: http://localhost:3000',
  BETTER_AUTH_URL: 'URL pública da API usada pelo Better Auth (cookies e redirects)',
  DATABASE_URL: 'Connection string do PostgreSQL',
  DISABLE_AUTH:
    'Desabilita a autenticação (guard global) — apenas em ambientes controlados (demo/dev)',
  EXPOSE_NETWORK:
    'Expõe a API para outros computadores da rede (true) ou a mantém só nesta máquina (false)',
  MAX_FILE_SIZE_MB: 'Tamanho máximo do arquivo de importação em megabytes',
  NODE_ENV: 'Ambiente de execução - development, production ou test',
  PORT: 'Porta da aplicação',
}

// Placeholder do .env.example: tem 55 caracteres, então passaria no min(32)
// e a API subiria assinando sessões com um segredo conhecido/público. O
// mesmo vale para um único caractere repetido (ex.: 'x'.repeat(32)), que não
// tem entropia real — ambos devem falhar a validação.
const SEGREDO_PLACEHOLDER = 'coloque_um_segredo_aleatorio_com_pelo_menos_32_caracteres'
const segredoSeguro = (valor: string): boolean =>
  valor !== SEGREDO_PLACEHOLDER && !/^(.)\1+$/.test(valor)

const envSchema = z
  .object({
    BETTER_AUTH_SECRET: z
      .string()
      .min(32)
      .refine(segredoSeguro, {
        message:
          'O valor não parece um segredo aleatório (placeholder do .env.example ou caractere único repetido).\n' +
          '       Gere um novo com: bun run gerar:secret  (ou: openssl rand -base64 32).',
      })
      .describe(schemaDescriptions.BETTER_AUTH_SECRET),
    BETTER_AUTH_TRUSTED_ORIGINS: z
      .string()
      .default('http://localhost:3000')
      .transform((value) =>
        value
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
      )
      .describe(schemaDescriptions.BETTER_AUTH_TRUSTED_ORIGINS),
    BETTER_AUTH_URL: z
      .url()
      .default('http://localhost:3001')
      .describe(schemaDescriptions.BETTER_AUTH_URL),
    DATABASE_URL: z.url().describe(schemaDescriptions.DATABASE_URL),
    // "true"/"false" em vez de z.coerce.boolean(): o coerce do Zod usa
    // Boolean(valor), então a string "false" viraria true — uma armadilha
    // clássica em variáveis de ambiente.
    DISABLE_AUTH: z
      .enum(['true', 'false'])
      .default('false')
      .transform((value) => value === 'true')
      .describe(schemaDescriptions.DISABLE_AUTH),
    // Mesmo motivo do DISABLE_AUTH abaixo: com z.coerce.boolean() a string
    // "false" viraria true e o modo local nunca seria aplicado.
    EXPOSE_NETWORK: z
      .enum(['true', 'false'])
      // Padrão seguro: sem o valor definido, a API escuta só em 127.0.0.1
      // (máquina local). Exposição à rede é decisão explícita (true no .env).
      .default('false')
      .transform((value) => value === 'true')
      .describe(schemaDescriptions.EXPOSE_NETWORK),
    MAX_FILE_SIZE_MB: z.coerce
      .number()
      .positive()
      .max(200)
      .default(50)
      .describe(schemaDescriptions.MAX_FILE_SIZE_MB),
    NODE_ENV: z.enum(['development', 'production', 'test']).describe(schemaDescriptions.NODE_ENV),
    PORT: z.coerce.number().default(3001).describe(schemaDescriptions.PORT),
  })
  // Trava de segurança: o modo sem autenticação é só para demo/dev. Um .env
  // copiado errado não pode abrir a API inteira em produção — o processo
  // falha na inicialização em vez de subir sem sessão.
  .refine((value) => !(value.NODE_ENV === 'production' && value.DISABLE_AUTH), {
    message:
      'DISABLE_AUTH=true não é permitido quando NODE_ENV=production. ' +
      'Desabilite a autenticação apenas em ambientes controlados (demo/dev).',
    path: ['DISABLE_AUTH'],
  })

type Env = z.infer<typeof envSchema>

let env: Env

try {
  env = envSchema.parse(process.env)
} catch (error) {
  if (error instanceof z.ZodError) {
    console.error(`
\x1b[31m\x1b[1m\n❌ Erro de Configuração\n\x1b[0m
`)

    // Issues de regra (ex.: combinação proibida) não são campo ausente:
    // mostrar a mensagem da regra em vez da descrição genérica do campo.
    const apenasRegras = error.issues.every((issue) => issue.code === 'custom')

    console.error(
      apenasRegras
        ? `\x1b[90mConfiguração de ambiente inválida:\n\x1b[0m`
        : `\x1b[90mAs seguintes variáveis de ambiente são obrigatórias:\n\x1b[0m`,
    )

    for (const issue of error.issues) {
      const fieldName = issue.path.join('.')
      const description =
        issue.code === 'custom'
          ? issue.message
          : schemaDescriptions[fieldName] || 'Campo obrigatório'

      console.error(`\x1b[31m  • ${fieldName}\x1b[0m`)
      console.error(`\x1b[90m    └─ ${description}\x1b[0m`)

      if (issue.code === 'invalid_type') {
        console.error(`\x1b[33m    ⚠️  Tipo esperado: ${issue.expected}\x1b[0m`)
      }

      // Comprimento insuficiente: mostra o tamanho real do valor atual (sem
      // expor o próprio valor) e, para o segredo, como gerar outro.
      if (issue.code === 'too_small') {
        const tamanhoAtual = process.env[fieldName]?.length ?? 0
        console.error(
          `\x1b[33m    ⚠️  Valor atual tem ${tamanhoAtual} caracteres (mínimo de segurança: ${issue.minimum}).\x1b[0m`,
        )

        if (fieldName === 'BETTER_AUTH_SECRET') {
          console.error(`\x1b[33m    💡 Gere um novo com: bun run gerar:secret\x1b[0m`)
        }
      }
    }

    if (apenasRegras) {
      console.error(`\n\x1b[90mCorrija os valores acima antes de iniciar.\n\x1b[0m`)
    } else {
      console.error(`\n\x1b[90m📝 Copie o arquivo .env.example:\n\x1b[0m`)
      console.error(`\x1b[36m   cp .env.example .env\n\x1b[0m`)
      console.error(`\x1b[90m   Depois edite o arquivo com os valores corretos.\n\x1b[0m`)
    }

    process.exit(1)
  }

  throw error
}

export { env }
