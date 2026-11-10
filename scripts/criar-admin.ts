/**
 * Cria um usuário admin no Better Auth (role 'admin').
 *
 * O sign-up público está desabilitado (disableSignUp: true em src/auth.ts),
 * então o primeiro admin precisa ser criado por este script, que insere o
 * usuário e a conta (provedor 'credential') diretamente no banco, com a
 * senha hasheada no mesmo formato usado pelo Better Auth.
 *
 * Uso:
 *   bun run auth:criar-admin -- <email> <senha> [nome]
 *
 * Exemplos:
 *   bun run auth:criar-admin -- admin@example.com "senha-segura" "Administrador"
 *   ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD=senha bun run auth:criar-admin
 */
import { hashPassword } from 'better-auth/crypto'
import { randomUUID } from 'node:crypto'

import { closePool, db } from '../src/database/client'
import { account, user } from '../src/database/schema'
import { env } from '../src/env'
import { AppError } from '../src/errors/AppError'
import { CommonValidators } from '../src/validation/validators'

async function criarAdmin(): Promise<void> {
  const email = process.argv[2] ?? process.env.ADMIN_EMAIL
  const password = process.argv[3] ?? process.env.ADMIN_PASSWORD
  const name = process.argv[4] ?? process.env.ADMIN_NAME ?? 'Administrador'

  if (!email || !password) {
    console.error(
      '\n❌ Uso: bun run auth:criar-admin -- <email> <senha> [nome]\n' +
        '   Ou defina ADMIN_EMAIL e ADMIN_PASSWORD no ambiente.\n',
    )
    await closePool()
    process.exit(1)
  }

  const { email: emailNormalizado, password: senha } = await validarCredenciais(email, password)

  if (env.NODE_ENV === 'production') {
    console.warn('\n ⚠️  Executando em produção — confirme que este é o objetivo.\n')
  }

  try {
    const existente = await db.query.user.findFirst({
      where: (t, { eq }) => eq(t.email, emailNormalizado),
    })

    if (existente) {
      console.error(`\n❌ Já existe um usuário com o e-mail ${emailNormalizado}.\n`)
      await closePool()
      process.exit(1)
    }

    const userId = randomUUID()
    const hashedPassword = await hashPassword(senha)

    await db.transaction(async (tx) => {
      await tx.insert(user).values({
        email: emailNormalizado,
        emailVerified: true,
        id: userId,
        name,
        role: 'admin',
      })

      await tx.insert(account).values({
        accountId: userId,
        id: randomUUID(),
        password: hashedPassword,
        providerId: 'credential',
        userId,
      })
    })

    console.log(`\n✅ Admin criado com sucesso!`)
    console.log(`   E-mail: ${emailNormalizado}`)
    console.log(`   Nome:   ${name}`)
    console.log(`   Role:   admin`)
    console.log(`\n   Acesse: ${env.BETTER_AUTH_URL}/api/auth/sign-in/email\n`)
  } catch (error) {
    console.error('\n❌ Erro ao criar admin:', error)
    await closePool()
    process.exit(1)
  }

  await closePool()
  process.exit(0)
}

/**
 * Valida e normaliza e-mail e senha com as mesmas regras da API
 * (src/validation/validators.ts), antes de qualquer acesso ao banco.
 * E-mail: formato válido, até 150 caracteres, sem espaços nas pontas e em
 * minúsculas. Senha: 8 a 128 caracteres, como nos schemas das rotas.
 */
async function validarCredenciais(
  email: string,
  password: string,
): Promise<{ email: string; password: string }> {
  try {
    return {
      email: CommonValidators.email(email).toLowerCase(),
      password: CommonValidators.senha(password),
    }
  } catch (error) {
    if (!(error instanceof AppError)) throw error

    const detalhes = error.details as null | { message?: string }[]
    console.error(`\n❌ ${detalhes?.[0]?.message ?? 'Dados inválidos'}\n`)
    await closePool()

    // process.exit() retorna never, mas o consistent-return do ESLint exige
    // um return explícito neste trecho.
    return process.exit(1)
  }
}

criarAdmin()
