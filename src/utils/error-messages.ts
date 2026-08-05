// ---------------------------------------------------------------------------
// Mensagens de erro das importações
// ---------------------------------------------------------------------------
//
// Erros de banco do Drizzle (DrizzleQueryError) embutem a query inteira na
// mensagem ("Failed query: insert into ..."), o que deixa o relatório ilegível
// e pode estourar o tamanho das colunas de erro — derrubando a importação
// inteira. Estes helpers extraem a mensagem real (vem em `cause`) e truncam
// os valores para os limites das colunas antes de persistir.
// ---------------------------------------------------------------------------

/** Limites das colunas de erro (com folga) para a persistência nunca falhar. */
export const LIMITES_COLUNAS = {
  /** import_report_error.error (varchar 1000) */
  error: 950,
  /** import_report_error.registration (varchar 30) */
  registration: 30,
  /** import_report.error_message (varchar 1000) */
  reportError: 990,
  /** import_report_error.student_name (varchar 255) */
  studentName: 255,
  /** import_report_error.value (varchar 500) */
  value: 450,
} as const

/**
 * Extrai a mensagem "real" de um erro. O DrizzleQueryError embute a query
 * inteira em `message` e guarda o erro original (ex.: o erro do PostgreSQL)
 * em `cause` — que é a mensagem que interessa ao relatório.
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
