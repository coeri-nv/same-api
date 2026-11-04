/**
 * Gera um BETTER_AUTH_SECRET aleatório e criptograficamente seguro.
 *
 * O Better Auth usa este segredo para assinar sessões e tokens: um valor
 * fraco (curto, repetido ou o placeholder do .env.example) compromete toda
 * a autenticação. Este script gera 32 bytes de aleatoriedade via
 * crypto.randomBytes, codificados em base64url (43 caracteres, sem '+' '/' '='
 * — seguro para colar no .env).
 *
 * Uso:
 *   bun run gerar:secret          → gera e imprime o segredo no terminal
 *   bun run gerar:secret -- --env → gera e grava no BETTER_AUTH_SECRET
 *                                    do .env (substitui o valor anterior)
 *
 * No Windows o Git Bash normalmente tem `openssl`, mas o Bun está sempre
 * disponível para quem roda o projeto — por isso o script existe.
 */
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

const envPath = new URL('../.env', import.meta.url)
const salvar = process.argv.includes('--env')

const segredo = randomBytes(32).toString('base64url')

if (!salvar) {
  console.log(`\n🔐 Segredo gerado (43 caracteres):\n`)
  console.log(`\x1b[36m${segredo}\x1b[0m\n`)
  console.log(`Cole no .env:\x1b[90m`)
  console.log(`  BETTER_AUTH_SECRET=${segredo}\x1b[0m`)
  console.log(`\n\x1b[90mUse --env para o script gravar direto no .env:\x1b[0m`)
  console.log(`\x1b[36m  bun run gerar:secret -- --env\x1b[0m\n`)
} else {
  if (!existsSync(envPath)) {
    console.error(
      `\n❌ O arquivo .env não existe. Crie a partir do exemplo:\n` +
        `\x1b[36m  cp .env.example .env\x1b[0m` +
        `\n\ne rode novamente: \x1b[36mbun run gerar:secret -- --env\x1b[0m\n`,
    )
    process.exit(1)
  }

  const conteudo = readFileSync(envPath, 'utf8')

  // Aviso se o segredo atual era fraco — ajuda a entender por que a troca
  // era necessária (o placeholder do .env.example passa no min(32) antigo).
  const anterior = conteudo.match(/^BETTER_AUTH_SECRET=(.*)$/m)?.[1]?.trim()
  if (anterior && !/^(?:.{32,})$/.test(anterior)) {
    console.warn(`\n⚠️  O segredo anterior tinha ${anterior.length} caracteres (mínimo: 32).`)
  } else if (anterior?.startsWith('coloque_um_segredo_aleatorio')) {
    console.warn(`\n⚠️  O segredo anterior era o placeholder de exemplo do .env.example.`)
  }
  if (anterior) {
    console.log(
      `\n🔁 Segredo anterior: ${anterior.slice(0, 4)}…${anterior.slice(-2)} (substituído)`,
    )
  }

  const novaLinha = `BETTER_AUTH_SECRET=${segredo}`
  const regexLinha = /^BETTER_AUTH_SECRET=.*$/m
  const novoConteudo = regexLinha.test(conteudo)
    ? conteudo.replace(regexLinha, novaLinha)
    : `${conteudo.trimEnd()}\n\n# Gerado por: bun run gerar:secret -- --env (não compartilhe este valor)\n${novaLinha}\n`

  writeFileSync(envPath, novoConteudo)

  console.log(
    `\n\x1b[32m✅ Novo segredo gravado em .env BETTER_AUTH_SECRET=${segredo.slice(0, 4)}…${segredo.slice(-2)}\x1b[0m`,
  )
  console.log(
    `\x1b[90m   Reinicie a API: sessões assinadas com o segredo antigo ficam inválidas.\x1b[0m\n`,
  )
}
