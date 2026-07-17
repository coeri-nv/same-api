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

/** Finaliza o estado de processamento. */
export function clearProcessing(): void {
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
 * Marca o servidor como em processamento de dados pesados
 * (ex.: seed, migrações, reprocessamento em lote).
 * Enquanto ativo, a rota /health responderá com 503.
 */
export function setProcessing(description: string): void {
  state = {
    description,
    isProcessing: true,
    startedAt: new Date(),
  }
}
