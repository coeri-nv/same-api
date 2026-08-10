import { afterAll, beforeAll } from 'bun:test'

type CanalConsole = 'error' | 'log'

const consolesOriginais = {
  error: console.error,
  log: console.log,
}

/**
 * Silencia canais do console durante os testes e restaura os originais ao final.
 *
 * Útil quando o código sob teste loga erros esperados (ex.: services com
 * `console.error` no catch) e isso polui a saída do terminal. Deve ser chamado
 * no escopo do módulo do arquivo de teste.
 *
 * @example
 * silenciarConsole() // silencia apenas o console.error
 * silenciarConsole('error', 'log')
 */
export function silenciarConsole(...canais: CanalConsole[]): void {
  const alvos: readonly CanalConsole[] = canais.length === 0 ? ['error'] : canais

  beforeAll(() => {
    for (const canal of alvos) {
      console[canal] = () => {}
    }
  })

  afterAll(() => {
    for (const canal of alvos) {
      console[canal] = consolesOriginais[canal]
    }
  })
}
