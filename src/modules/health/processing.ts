type ProcessingInfo =
  | {
      description: null
      isProcessing: false
      startedAt: null
    }
  | {
      description: string
      isProcessing: true
      startedAt: Date
    }

let state: ProcessingInfo = {
  description: null,
  isProcessing: false,
  startedAt: null,
}

// Lock global exclusivo de operações pesadas (importações, seed, etc.).
// Garante que apenas UMA operação rode por vez, inclusive entre módulos
// diferentes — ex.: importação de matrículas e de frequências não podem
// rodar simultaneamente, pois ambas substituem dados completos.
let lockAdquirido = false

/**
 * Libera o lock global e finaliza o estado de processamento.
 * Deve ser chamado em `finally` por quem adquiriu o lock.
 */
export function finishProcessing(): void {
  lockAdquirido = false
  state = {
    description: null,
    isProcessing: false,
    startedAt: null,
  }
}

/** Retorna informações detalhadas sobre o estado de processamento. */
export function getProcessingInfo(): ProcessingInfo {
  return state
}

/** Retorna `true` se o servidor estiver processando dados no momento. */
export function isProcessing(): boolean {
  return state.isProcessing
}

/**
 * Tenta adquirir o lock global e marcar o servidor como em processamento de
 * dados pesados de forma atômica.
 *
 * Retorna `false` se já existir outra operação em andamento — o chamador deve
 * abortar (ex.: lançar ImportacaoConcorrenteError). Enquanto ativo, a rota
 * /health responde com 503 e o db-guard bloqueia as demais rotas.
 */
export function tryStartProcessing(description: string): boolean {
  if (lockAdquirido) return false

  lockAdquirido = true
  state = {
    description,
    isProcessing: true,
    startedAt: new Date(),
  }
  return true
}
