/**
 * Identificação de erros de indisponibilidade do PostgreSQL.
 *
 * O driver `pg` falha com um `Error` que traz em `code` o código do sistema
 * (`ECONNREFUSED`, `ETIMEDOUT`, ...) ou o SQLSTATE do próprio servidor
 * (`08xxx` para falha de conexão, `57Pxx` para desligamento/recovery). O
 * Drizzle embrulha esse erro em um `DrizzleQueryError` — cuja mensagem é
 * "Failed query: ..." — e guarda o original em `cause`; o Better Auth, por
 * sua vez, converte tudo em `INTERNAL_SERVER_ERROR`.
 *
 * Sem olhar o `cause`, o sintoma (500 genérico) esconde a causa real
 * (Postgres fora do ar) e enche o log de stack trace. Estes códigos são os
 * que significam "o banco não está atendendo" — e não "a query está errada".
 */
const CODIGOS_BANCO_INDISPONIVEL = new Set([
  // SQLSTATE 57Pxx — servidor desligando ou em recovery
  '57P01',
  '57P02',
  '57P03',
  // SQLSTATE classe 08 — connection exception
  '08000',
  '08001',
  '08003',
  '08004',
  '08006',
  // libuv/Node: conexão não estabelecida ou perdida no caminho
  'ECONNREFUSED',
  'ECONNRESET',
  'EHOSTUNREACH',
  'ENETUNREACH',
  'ENOTFOUND',
  'EPIPE',
  'ETIMEDOUT',
])

/**
 * Resumo de UMA linha para log: mensagem + severidade/SQLSTATE quando existem.
 *
 * O `Error` do `pg` carrega o `Client` inteiro como propriedade própria
 * (`error.client`) — passar o objeto direto para o console despeja centenas
 * de linhas de funções e estado interno da conexão sem nenhuma informação
 * útil para diagnosticar o problema.
 */
export function describeDatabaseError(error: unknown): string {
  if (!(error instanceof Error)) {
    return String(error)
  }

  const { code, severity } = error as { code?: unknown; severity?: unknown }
  const detalhes = [severity, code].filter((valor): valor is string => typeof valor === 'string')

  return detalhes.length > 0 ? `${error.message} (${detalhes.join(', ')})` : error.message
}

/**
 * `true` quando o erro (ou algo na sua cadeia de `cause`) indica que o banco
 * de dados está inacessível. Nesse caso a requisição não chegou a executar:
 * o correto é responder 503 (serviço indisponível), não 500.
 */
export function isDatabaseUnavailable(error: unknown): boolean {
  const visitados = new Set<unknown>()
  let atual: unknown = error

  while (atual !== null && typeof atual === 'object' && !visitados.has(atual)) {
    visitados.add(atual)

    const { cause, code } = atual as { cause?: unknown; code?: unknown }
    if (typeof code === 'string' && CODIGOS_BANCO_INDISPONIVEL.has(code)) {
      return true
    }

    atual = cause
  }

  return false
}
