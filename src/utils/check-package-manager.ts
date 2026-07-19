/**
 * Verifica se o gerenciador de pacotes em uso é o bun.
 * Bloqueia a execução via npm/yarn/pnpm com mensagem de erro clara.
 *
 * Deve ser chamado no topo do entrypoint da aplicação (src/index.ts).
 */
export function ensureBunPackageManager(): void {
  // Se está rodando no runtime Bun, está tudo certo
  // (funciona mesmo quando executado via PM2, que não herda npm_execpath)
  if (process.versions.bun) {
    return
  }

  const npmExecPath = process.env.npm_execpath || ''
  const segments = npmExecPath.split(/[/\\]/)
  const pmName = segments[segments.length - 1]?.toLowerCase() || ''

  if (pmName !== 'bun' && pmName !== 'bun.exe') {
    console.error('❌ Use apenas bun como gerenciador de pacotes! Execute: bun run dev')
    process.exit(1)
  }
}
