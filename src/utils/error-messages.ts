// ---------------------------------------------------------------------------
// Mensagens de erro das importações
// ---------------------------------------------------------------------------
//
// Erros de banco do Drizzle (DrizzleQueryError) embutem a query inteira na
// mensagem ("Failed query: insert into ..."), o que deixa a mensagem ilegível
// e pode estourar o tamanho das colunas. Estes helpers extraem a mensagem
// real (vem em `cause`) e truncam os valores para os limites das colunas.
// ---------------------------------------------------------------------------

/** Limites para truncar mensagens de erro retornadas na resposta da importação. */
export const LIMITES_COLUNAS = {
  error: 950,
  registration: 30,
  studentName: 255,
  value: 450,
} as const

/**
 * Extrai a mensagem "real" de um erro. O DrizzleQueryError embute a query
 * inteira em `message` e guarda o erro original (ex.: o erro do PostgreSQL)
 * em `cause` — que é a mensagem que interessa.
 */
export function extrairMensagemErro(error: unknown): string {
  if (error instanceof Error) {
    const causa = (error as { cause?: unknown }).cause

    if (causa instanceof Error && causa.message) return causa.message

    return error.message
  }

  return String(error)
}

export function truncarTexto(valor: null | string, maxLength: number): null | string {
  if (valor === null) return null

  return valor.length > maxLength ? valor.slice(0, maxLength) : valor
}
