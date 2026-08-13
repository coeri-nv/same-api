export interface FormattedValidationError {
  field: string
  message: string
  problem?: string
  value?: unknown
}

export function extractValidationErrors(error: unknown): FormattedValidationError[] {
  if (!error) return []

  const errorObj = error as Record<string, unknown>

  if (errorObj.all && Array.isArray(errorObj.all)) {
    return (
      errorObj.all as Array<{ message?: string; path?: string; summary?: string; value?: unknown }>
    ).map((err) => {
      const fieldPath = (err.path || '').slice(1).replaceAll('/', '.') || 'root'

      return {
        field: fieldPath,
        message: err.summary || err.message || 'Erro de validação',
        problem: translateErrorMessage(err.summary || err.message),
        value: err.value,
      }
    })
  }

  if (
    errorObj.validatorErrors &&
    Array.isArray(errorObj.validatorErrors) &&
    errorObj.validatorErrors.length > 0
  ) {
    return (errorObj.validatorErrors as Array<Record<string, unknown>>).map((err) => ({
      field: ((err.path as string) || '').replace(/^\//, '') || 'desconhecido',
      message: translateErrorMessage((err.message as string) || 'Erro de validação'),
    }))
  }

  return []
}

function translateErrorMessage(englishMessage?: string): string {
  if (!englishMessage) return 'Erro de validação'

  const message = englishMessage.trim()

  if (message.includes('but found:') && message.includes('undefined')) {
    return 'Campo obrigatório'
  }

  const patterns: Array<[RegExp, string]> = [
    [/expected string to match 'uuid' format/i, 'Deve ser um UUID válido'],
    [/expected string to match 'email' format/i, 'Deve ser um email válido'],
    [/expected string to match 'date-time'/i, 'Deve ser uma data/hora válida'],
    [/expected string to match/i, 'Formato inválido'],
    [/expected string length greater or equal to (\d+)/i, 'Mínimo de $1 caracteres obrigatório'],
    [/expected string length less or equal to (\d+)/i, 'Máximo de $1 caracteres ultrapassado'],
    [/expected (?:integer|number) to be less or equal to (\d+)/i, 'Valor máximo de $1 permitido'],
    [
      /expected (?:integer|number) to be greater or equal to (\d+)/i,
      'Valor mínimo de $1 obrigatório',
    ],
    [/expected string(?!\s*to)/i, 'Deve ser um texto'],
    [/expected number/i, 'Deve ser um número válido'],
    [/expected boolean/i, 'Deve ser verdadeiro ou falso'],
    [/expected integer/i, 'Deve ser um número inteiro'],
    [/expected object/i, 'Deve ser um objeto válido'],
    [/expected array/i, 'Deve ser uma lista (array)'],
    [/expected property/i, 'Campo obrigatório ausente'],
    [/required/i, 'Este campo é obrigatório'],
    [/cannot be null/i, 'Campo não pode ser nulo'],
    [/cannot be undefined/i, 'Campo não pode ser indefinido'],
  ]

  for (const [pattern, translation] of patterns) {
    if (pattern.test(message)) {
      return message.replace(pattern, translation)
    }
  }

  return message
}
